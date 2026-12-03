/**
 * Runewise cloud backup inbox (Google Apps Script web app). See docs/cloud-backup.md.
 *
 * The game POSTs a save backup here; this writes it as a JSON file into
 * "Runewise playtests/<player>/" in the Drive of whoever deployed it. It only
 * accepts a player whose key matches a hash in Keys.js (kept out of git), it
 * never stores the key, and it can't read anything back: there is no way to
 * list or fetch saves through this URL. The drive.file scope means it can only
 * touch files it created itself.
 *
 * Keys.js defines:  var PLAYER_KEY_HASHES = { robin: '<sha-256 hex of the key>' };
 */

var ROOT_NAME = 'Runewise playtests';
var MAX_CHARS = 5 * 1000 * 1000;
var PLAYER_RE = /^[a-z0-9_-]{1,24}$/;
var FOLDER_MIME = 'application/vnd.google-apps.folder';

/** Run once from the editor: asks for permission and makes the Drive folder. */
function setup() {
  var id = folderId_('ROOT', ROOT_NAME, null);
  console.log('Backups go to https://drive.google.com/drive/folders/' + id);
}

/** A health check that reveals nothing. */
function doGet() {
  return reply_({ ok: true, app: 'runewise-cloud-backup', v: 1 });
}

function doPost(e) {
  try {
    var body = (e && e.postData && e.postData.contents) || '';
    if (body.length > MAX_CHARS) return reply_({ ok: false, error: 'too-big' });
    var msg;
    try { msg = JSON.parse(body); } catch (err) { return reply_({ ok: false, error: 'bad-json' }); }
    if (!msg || msg.app !== 'runewise') return reply_({ ok: false, error: 'bad-json' });
    var player = String(msg.player || '');
    if (!PLAYER_RE.test(player) || !keyOk_(player, String(msg.key || ''))) return reply_({ ok: false, error: 'bad-key' });
    var data = msg.data;
    if (!data || data.game !== 'runewise' || data.kind !== 'save-export' || !data.save) return reply_({ ok: false, error: 'not-a-save' });
    var reason = String(msg.reason || 'sync').replace(/[^a-z0-9-]/gi, '').slice(0, 24) || 'sync';
    var lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      var folder = folderId_('PLAYER_' + player, player, folderId_('ROOT', ROOT_NAME, null));
      var name = Utilities.formatDate(new Date(), 'UTC', "yyyy-MM-dd'T'HHmmss'Z'") + '_' + reason + '.json';
      Drive.Files.create({ name: name, parents: [folder], mimeType: 'application/json' }, Utilities.newBlob(JSON.stringify(data), 'application/json', name), { fields: 'id' });
      return reply_({ ok: true, name: name });
    } finally {
      lock.releaseLock();
    }
  } catch (err) {
    console.error(err);
    return reply_({ ok: false, error: 'server' });
  }
}

function keyOk_(player, key) {
  var table = typeof PLAYER_KEY_HASHES === 'object' && PLAYER_KEY_HASHES ? PLAYER_KEY_HASHES : {};
  var want = Object.prototype.hasOwnProperty.call(table, player) ? table[player] : null;
  if (typeof want !== 'string' || key.length < 16) return false;
  var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, key, Utilities.Charset.UTF_8);
  var hex = bytes.map(function (b) { return ((b + 256) % 256).toString(16).padStart(2, '0'); }).join('');
  return hex === want;
}

/** The folder whose id is stored under `prop`, made again if it was deleted or trashed. */
function folderId_(prop, name, parent) {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty(prop);
  if (id) {
    try {
      var f = Drive.Files.get(id, { fields: 'id,trashed' });
      if (f && !f.trashed) return id;
    } catch (err) { /* gone: make a new one */ }
  }
  var meta = { name: name, mimeType: FOLDER_MIME };
  if (parent) meta.parents = [parent];
  var made = Drive.Files.create(meta, null, { fields: 'id' });
  props.setProperty(prop, made.id);
  return made.id;
}

function reply_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
