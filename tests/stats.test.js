import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  firstNameOf, possessive, defaultYear, postStats, reactionName, reactionPlural, isOwnPost, isOwnComment, ownPostTimes,
  reactionStats, commentStats, bucketOf, networkStats, detectMe, inboxThreads, alterEgo, labelsOf, ratingsOf,
  assignTopics, topTopics, topicOfPost,
} from '../js/stats.js';
import { parseUrn } from '../js/export.js';
import { idAt, share, activityLink, commentLink } from './helpers.js';

test('names', () => {
  assert.equal(firstNameOf({ firstName: '  Mary Ann ' }), 'Mary');
  assert.equal(firstNameOf(null), '');
  assert.equal(possessive('Alex'), "Alex's");
  assert.equal(possessive('James'), "James's");
});

test('post stats use the user time zone for year, weekday and hour', () => {
  const shares = [
    share('2026-01-01T03:00:00Z'), // 31 Dec 2025, 10 PM Eastern: prior year
    share('2027-01-01T03:00:00Z'), // 31 Dec 2026, 10 PM Eastern: this year
    share('2026-03-14T14:00:00Z'), // Saturday 10 AM
    share('2026-03-16T13:00:00Z'), // Monday 9 AM
    share('2026-03-17T14:30:00Z'), // Tuesday 10:30 AM
  ];
  const s = postStats(shares, { year: 2026, tz: 'America/New_York' });
  assert.equal(s.count, 4);
  assert.equal(s.prior, 1);
  assert.equal(s.weekend, 1);
  assert.equal(s.first.local.day, 14);
  assert.equal(s.hours[22], 1);
  assert.equal(s.peak.count, 3);
  assert.equal(s.peak.share, 0.75);
  assert.ok(s.peak.start <= 9 && s.peak.start + s.peak.len - 1 >= 10);
  const utc = postStats(shares, { year: 2026, tz: 'UTC' });
  assert.deepEqual([utc.count, utc.prior, utc.first.local.month], [4, 0, 0]);
  assert.equal(postStats([], { year: 2026 }).peak, null);
  assert.equal(defaultYear({ shares }, 'UTC'), 2027);
});

test('reaction names and plurals', () => {
  assert.equal(reactionName('PRAISE'), 'Celebrate');
  assert.equal(reactionName('SOME_NEW_TYPE'), 'Some New Type');
  assert.equal(reactionPlural('PRAISE', 89), 'Celebrates');
  assert.equal(reactionPlural('INTEREST', 2), 'Insightful reactions');
  assert.equal(reactionPlural('ENTERTAINMENT', 1), 'Funny reaction');
  assert.equal(reactionPlural('LIKE', 1), 'Like');
});

// The user's own post. Its activity ID differs from its share ID but was created within a second of it.
const OWN = '2026-04-10T12:00:00Z';
const own = share(OWN, 'my post');
const ownActivity = idAt('2026-04-10T12:00:00.600Z', 77);
const otherPost = idAt('2026-04-11T09:00:00Z');
const myCommentAt = '2026-04-10T13:00:00Z';
const theirCommentAt = '2026-04-10T14:00:00Z';
const comments = [{ date: new Date(myCommentAt), message: 'thanks!', urn: parseUrn(activityLink(ownActivity)) }];
const reaction = (type, iso, link) => ({ type, date: new Date(iso), link, urn: parseUrn(link) });

test('own posts and own comments are matched by ID time', () => {
  const times = ownPostTimes([own]);
  assert.equal(isOwnPost(parseUrn(activityLink(ownActivity)), times), true);
  assert.equal(isOwnPost(parseUrn(activityLink(otherPost)), times), false);
  assert.equal(isOwnPost(parseUrn(activityLink(idAt('2026-04-10T12:00:03Z'))), times), false);
  assert.equal(isOwnComment(parseUrn(commentLink(ownActivity, idAt('2026-04-10T13:00:40Z'))), comments), true);
  assert.equal(isOwnComment(parseUrn(commentLink(ownActivity, idAt(theirCommentAt))), comments), false);
  assert.equal(isOwnComment(parseUrn(activityLink(ownActivity)), comments), false);
});

test('reactions for other people exclude own posts unless on someone else\'s comment', () => {
  const reactions = [
    reaction('LIKE', '2026-04-10T12:30:00Z', activityLink(ownActivity)), // own post: excluded
    reaction('PRAISE', '2026-04-11T10:00:00Z', activityLink(otherPost)), // someone else's post
    reaction('PRAISE', '2026-04-10T15:00:00Z', commentLink(ownActivity, idAt(theirCommentAt))), // their comment on my post
    reaction('EMPATHY', '2026-04-10T15:01:00Z', commentLink(ownActivity, idAt(myCommentAt))), // my own comment on my post: excluded
    reaction('INTEREST', '2025-12-31T10:00:00Z', activityLink(otherPost)), // last year
    reaction('LIKE', '2026-05-01T10:00:00Z', activityLink(otherPost)),
    reaction('LIKE', '2026-05-02T10:00:00Z', activityLink(otherPost)),
    reaction('LIKE', '2026-05-03T10:00:00Z', activityLink(otherPost)),
  ];
  const r = reactionStats(reactions, [own], comments, { year: 2026, tz: 'UTC' });
  assert.equal(r.total, 7);
  assert.equal(r.forOthers, 5);
  assert.deepEqual(r.others.map(x => [x.type, x.count]), [['LIKE', 3], ['PRAISE', 2]]);
  assert.deepEqual(r.signature, { type: 'PRAISE', name: 'Celebrate', count: 2 });
  assert.equal(reactionStats([], [], [], { year: 2026 }).signature, null);
});

test('comment count for the year', () => {
  assert.equal(commentStats(comments, { year: 2026, tz: 'UTC' }).count, 1);
  assert.equal(commentStats(comments, { year: 2025, tz: 'UTC' }).count, 0);
});

test('network buckets match in order: founder, recruiter, leader, product', () => {
  assert.equal(bucketOf('Co-Founder & CEO'), 'founder');
  assert.equal(bucketOf('Founder, Talent Recruiting'), 'founder');
  assert.equal(bucketOf('Senior Technical Recruiter'), 'recruiter');
  assert.equal(bucketOf('Talent Acquisition Partner'), 'recruiter');
  assert.equal(bucketOf('VP, Product'), 'leader');
  assert.equal(bucketOf('Head of Design'), 'leader');
  assert.equal(bucketOf('Senior Product Manager'), 'product');
  assert.equal(bucketOf('Software Engineer'), null);
  assert.equal(bucketOf(''), null);
  const conns = [
    { url: 'a', position: 'CEO', connectedOn: new Date('2026-02-01T00:00:00Z') },
    { url: 'b', position: 'Product Designer', connectedOn: new Date('2026-03-01T00:00:00Z') },
    { url: 'c', position: 'Recruiter', connectedOn: new Date('2025-03-01T00:00:00Z') },
  ];
  assert.deepEqual(networkStats(conns, { year: 2026, tz: 'UTC' }), { count: 2, buckets: { founder: 1, recruiter: 0, leader: 0, product: 1 }, total: 3 });
});

const ME = 'https://www.linkedin.com/in/me-sample';
const m = (conv, iso, sender, extra = {}) => ({
  conv, date: new Date(iso), rawDate: iso, sender, from: sender.split('/').pop(), recipients: [sender === ME ? 'https://x/them' : ME],
  title: '', subject: '', content: `msg ${conv}`, folder: 'INBOX', ...extra,
});

test('inbox threads: started by someone else, in the year, not spam', () => {
  const messages = [
    m('c1', '2026-02-01T10:00:00Z', 'https://x/recruiter'), m('c1', '2026-02-02T10:00:00Z', ME),
    m('c2', '2026-03-01T10:00:00Z', ME), m('c2', '2026-03-02T10:00:00Z', 'https://x/friend'),
    m('c3', '2025-12-30T10:00:00Z', 'https://x/old'), m('c3', '2026-01-05T10:00:00Z', 'https://x/old'),
    m('c4', '2026-04-01T10:00:00Z', 'https://x/spammer', { folder: 'SPAM' }),
    m('c5', '2026-05-01T10:00:00Z', 'https://x/founder'),
  ];
  assert.equal(detectMe(messages), ME);
  const conns = [{ url: 'https://x/recruiter/', position: 'Recruiter' }];
  const { me, threads } = inboxThreads(messages, conns, { year: 2026, tz: 'UTC' });
  assert.equal(me, ME);
  assert.deepEqual(threads.map(t => t.conv), ['c1', 'c5']);
  assert.equal(threads[0].replied, true);
  assert.equal(threads[0].count, 2);
  assert.equal(threads[0].position, 'Recruiter');
  assert.equal(threads[1].replied, false);
});

test('alter ego from ad targeting, with the gender inference as fallback', () => {
  const ae = alterEgo({ 'Member Age': ['25-34'], 'Member Skills': ['Juggling'], 'Graduation Year': ['2015'], 'High Value Audience Segments': ['Plant people'], 'Standard Audience Segments': ['Plant people', 'Cyclists'] },
    [{ type: 'Gender', value: 'FEMALE' }]);
  assert.equal(ae.gender, 'Female');
  assert.equal(ae.age, '25 to 34');
  assert.equal(ae.gradYear, '2015');
  assert.deepEqual(ae.segments, ['Plant people', 'Cyclists']);
  assert.equal(alterEgo(null, null).gender, '');
});

test('labels are boolean inferences set to true', () => {
  assert.deepEqual(labelsOf([{ type: 'Open to work', value: 'true' }, { type: 'Job seeker', value: 'false' }, { type: 'Influencer', value: 'Yes' }, { type: 'Gender', value: 'FEMALE' }]), ['Open to work', 'Influencer']);
});

test('ratings: the highest knowledge score, its topics and categories, and other high matches', () => {
  const cred = [
    { scoreType: 'Knowledge', topic: 'Gardening', category: 'Role and scope', value: 4 },
    { scoreType: 'Knowledge', topic: 'Gardening', category: 'Content and output', value: 4 },
    { scoreType: 'Knowledge', topic: 'Baking', category: 'Tenure and experience', value: 3 },
    { scoreType: 'Knowledge', topic: 'Cycling', category: 'Validation and influence', value: 4 },
    { scoreType: 'Influence', topic: 'Baking', category: 'Role and scope', value: 9 },
    { scoreType: 'Knowledge', topic: 'Baking', category: 'Something else', value: 5 },
    { scoreType: 'Knowledge', topic: 'Baking', category: 'Role and scope', value: null },
  ];
  const topical = [
    { scoreType: 'Knowledge', topic: 'Gardening', value: 'High match' },
    { scoreType: 'Knowledge', topic: 'Pottery', value: 'High match' },
    { scoreType: 'Knowledge', topic: 'Chess', value: 'Low match' },
    { scoreType: 'Interest', topic: 'Sailing', value: 'High match' },
  ];
  const r = ratingsOf(cred, topical);
  assert.equal(r.max, 4);
  assert.equal(r.outOf, 4);
  assert.deepEqual(r.topics, [{ topic: 'Gardening', categories: ['Role and scope', 'Content and output'] }, { topic: 'Cycling', categories: ['Validation and influence'] }]);
  assert.deepEqual(r.categories, ['Role and scope', 'Content and output', 'Validation and influence']);
  assert.deepEqual(r.matches, ['Pottery']);
  assert.equal(ratingsOf(null, null).max, null);
});

test('topics: first match wins, keywords match whole words and hashtags, typed counts are approximate', () => {
  const topics = [
    { name: 'AI', keywords: ['ai'] },
    { name: 'Design', keywords: ['design systems', '#design'] },
    { name: 'Hiring', keywords: ['hiring'], count: '12' },
    { name: '', keywords: ['unnamed'] },
  ];
  const posts = ['I said hello', 'AI in schools', 'Design  systems are fun', 'Love #design rules', 'AI and design systems', 'hiring now', 'unnamed thing']
    .map(text => ({ text }));
  const a = assignTopics(posts, topics);
  assert.deepEqual(a.topics.map(t => [t.name, t.count, t.matched, t.approx]), [['AI', 2, 2, false], ['Design', 2, 2, false], ['Hiring', 12, 1, true], ['', 1, 1, false]]);
  assert.equal(a.unassigned, 1);
  assert.deepEqual(topTopics(a).map(t => t.name), ['Hiring', 'AI', 'Design']);
  assert.deepEqual(topTopics(a, 1).map(t => t.name), ['Hiring']);
  assert.equal(topicOfPost({ text: 'more #Design' }, topics), 'Design');
  assert.equal(topicOfPost({ text: 'nothing' }, topics), null);
  assert.equal(topicOfPost(null, topics), null);
});
