import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  fileKey, exportDate, parseUrn, parseProfile, parseShares, parseComments, parseReactions, parseConnections,
  parseMessages, parseAdTargeting, parseInferences, parseTopical, parseCredibility, parseExport, mergeExports, normUrl,
} from '../js/export.js';
import { idAt, shareLink, commentLink } from './helpers.js';

test('fileKey matches exact base names, with or without a numeric suffix', () => {
  assert.equal(fileKey('Complete_LinkedInDataExport_12-31-2026/Shares.csv'), 'shares');
  assert.equal(fileKey('Shares_31946533.csv'), 'shares');
  assert.equal(fileKey('folder\\Profile.csv'), 'profile');
  assert.equal(fileKey('Profile Summary.csv'), null);
  assert.equal(fileKey('messages.csv'), 'messages');
  assert.equal(fileKey('Inferred Credibility Scores.csv'), 'credibility');
  assert.equal(fileKey('Topical_profile_inferences_alpha.csv'), 'topical');
  assert.equal(fileKey('SharesExtra.csv'), null);
  assert.equal(fileKey('Shares_abc.csv'), null);
  assert.equal(fileKey('Learning.csv'), null);
});

test('exportDate reads the download date from the archive name', () => {
  assert.equal(exportDate('Complete_LinkedInDataExport_12-05-2026'), Date.UTC(2026, 11, 5));
  assert.equal(exportDate('my-export'), null);
});

test('parseUrn reads post and comment IDs and their times', () => {
  const post = idAt('2026-04-01T10:00:00Z'), cmt = idAt('2026-04-02T08:00:00Z', 9);
  const s = parseUrn(shareLink(post));
  assert.equal(s.kind, 'share');
  assert.equal(s.id, post);
  assert.equal(s.time, Date.parse('2026-04-01T10:00:00Z'));
  const c = parseUrn(commentLink(post, cmt));
  assert.equal(c.kind, 'activity');
  assert.equal(c.commentId, cmt);
  assert.equal(c.commentTime, Date.parse('2026-04-02T08:00:00Z'));
  assert.deepEqual(parseUrn('not a link'), { kind: '', id: '', time: null, commentId: '', commentTime: null });
});

test('profile, shares, comments and reactions', () => {
  assert.deepEqual(parseProfile('First Name,Last Name,Headline\nSam,Rivera,Designer\n'), { firstName: 'Sam', lastName: 'Rivera' });
  const id = idAt('2026-02-03T15:00:00Z');
  const shares = parseShares(`Date,ShareLink,ShareCommentary,SharedUrl,MediaUrl,Visibility\n2026-02-03 15:00:00,${shareLink(id)},"Hello, ""world""",,,MEMBER_NETWORK\nbad,x,,,,\n`);
  assert.equal(shares.length, 1);
  assert.equal(shares[0].text, 'Hello, "world"');
  assert.equal(shares[0].urn.id, id);
  const comments = parseComments(`Date,Link,Message\n2026-02-04 09:00:00,${shareLink(id)},"I \\"mostly\\" agree"\n`);
  assert.equal(comments[0].message, 'I "mostly" agree');
  const reactions = parseReactions(`Date,Type,Link\n2026-02-05 10:00:00,praise,${shareLink(id)}\n`);
  assert.equal(reactions[0].type, 'PRAISE');
  assert.equal(reactions[0].urn.id, id);
});

test('connections skip the Notes preamble', () => {
  const text = 'Notes:\n"When exporting your connection data, you may notice that some of the email addresses are missing."\n\nFirst Name,Last Name,URL,Email Address,Company,Position,Connected On\nSam,Lee,https://www.linkedin.com/in/sam-lee-sample,,Acme,Product Manager,14 Mar 2026\n,,,,,,\n';
  const c = parseConnections(text);
  assert.equal(c.length, 1);
  assert.equal(c[0].position, 'Product Manager');
  assert.equal(c[0].connectedOn.toISOString(), '2026-03-14T00:00:00.000Z');
});

test('messages normalise profile URLs', () => {
  const text = 'CONVERSATION ID,CONVERSATION TITLE,FROM,SENDER PROFILE URL,TO,RECIPIENT PROFILE URLS,DATE,SUBJECT,CONTENT,FOLDER\n' +
    'c1,,Pat,https://www.linkedin.com/in/Pat-Sample/,Me,"https://www.linkedin.com/in/me-sample,https://www.linkedin.com/in/other/",2026-05-01 10:00:00 UTC,Hi,"A role?",INBOX\n';
  const [m] = parseMessages(text);
  assert.equal(m.sender, 'https://www.linkedin.com/in/pat-sample');
  assert.deepEqual(m.recipients, ['https://www.linkedin.com/in/me-sample', 'https://www.linkedin.com/in/other']);
  assert.equal(m.folder, 'INBOX');
  assert.equal(normUrl(' https://X.com/a// '), 'https://x.com/a');
});

test('ad targeting lists split on semicolons and merge repeated columns', () => {
  const ad = parseAdTargeting('Member Age,Member Skills,Member Skills\n25-34,"Juggling; Knitting","Knitting;Baking"\n');
  assert.deepEqual(ad['Member Age'], ['25-34']);
  assert.deepEqual(ad['Member Skills'], ['Juggling', 'Knitting', 'Baking']);
  assert.deepEqual(parseAdTargeting('Member Age\n'), {});
});

test('inferences and topical profile', () => {
  const inf = parseInferences('Category,Type of inference,Description,Inference\nProfile,Open to work,Thinks so,true\n');
  assert.deepEqual(inf, [{ category: 'Profile', type: 'Open to work', description: 'Thinks so', value: 'true' }]);
  const top = parseTopical('ScoreType,Topic,Value,Type\nKnowledge,Gardening,High match,Inferred\n');
  assert.deepEqual(top, [{ scoreType: 'Knowledge', topic: 'Gardening', value: 'High match', type: 'Inferred' }]);
});

test('credibility keeps each row\'s most recent dated value', () => {
  const text = 'ScoreType,Topic,Category,Range,2026-03-01,2026-06-01,2026-01-01\n' +
    'Knowledge,Gardening,Role and scope,1-4,3,,2\n' +
    'Knowledge,Baking,Content and output,1-4,2,4,1\n';
  const rows = parseCredibility(text);
  assert.deepEqual(rows.map(r => [r.topic, r.value, r.asOf]), [['Gardening', 3, '2026-03-01'], ['Baking', 4, '2026-06-01']]);
});

test('parseExport ignores unknown files and reports bad ones without failing', () => {
  const p = parseExport({
    name: 'Complete_LinkedInDataExport_06-01-2026',
    files: [
      { path: 'x/Profile.csv', text: 'First Name,Last Name\nSam,Lee\n' },
      { path: 'x/Learning.csv', text: 'whatever' },
      { path: 'x/Shares.csv', text: 'no,header\n' },
    ],
  });
  assert.deepEqual(Object.keys(p.data), ['profile']);
  assert.equal(p.errors.length, 1);
  assert.match(p.errors[0], /Shares\.csv/);
  assert.equal(p.date, Date.UTC(2026, 5, 1));
});

const MSG_HEAD = 'CONVERSATION ID,CONVERSATION TITLE,FROM,SENDER PROFILE URL,TO,RECIPIENT PROFILE URLS,DATE,SUBJECT,CONTENT,FOLDER\n';
const msg = (conv, date, sender) => `${conv},,X,${sender},Y,https://www.linkedin.com/in/me-sample,${date},,hello,INBOX\n`;

test('mergeExports de-duplicates lists and takes snapshots from the newest export that has them', () => {
  const older = parseExport({
    name: 'Complete_LinkedInDataExport_10-01-2026',
    files: [
      { path: 'Profile.csv', text: 'First Name,Last Name\nOld,Name\n' },
      { path: 'messages.csv', text: MSG_HEAD + msg('c1', '2026-05-01 10:00:00 UTC', 'https://a') + msg('c1', '2026-05-02 10:00:00 UTC', 'https://a') },
      { path: 'Inferred Credibility Scores.csv', text: 'ScoreType,Topic,Category,Range,2026-09-01\nKnowledge,Baking,Role and scope,1-4,4\n' },
    ],
  });
  const newer = parseExport({
    name: 'Complete_LinkedInDataExport_12-01-2026',
    files: [
      { path: 'Profile.csv', text: 'First Name,Last Name\nNew,Name\n' },
      { path: 'messages.csv', text: MSG_HEAD + msg('c1', '2026-05-02 10:00:00 UTC', 'https://a') + msg('c2', '2026-11-01 10:00:00 UTC', 'https://b') },
    ],
  });
  for (const order of [[older, newer], [newer, older]]) {
    const m = mergeExports(order);
    assert.equal(m.profile.firstName, 'New');
    assert.equal(m.messages.length, 3);
    assert.deepEqual(m.messages.map(x => x.conv), ['c1', 'c1', 'c2']);
    assert.equal(m.credibility[0].topic, 'Baking');
    assert.deepEqual(m.sources.map(s => s.name), [older.name, newer.name]);
  }
});
