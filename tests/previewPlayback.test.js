import test from 'node:test';
import assert from 'node:assert/strict';
import { getPreviewFallbackItems, youtubeWatchUrl } from '../src/utils/previewPlayback.js';

test('builds YouTube URLs only from validated video keys', () => {
  assert.equal(youtubeWatchUrl('AbCdEfGhI_1'), 'https://www.youtube.com/watch?v=AbCdEfGhI_1');
  assert.equal(youtubeWatchUrl('javascript:alert(1)'), null);
  assert.equal(youtubeWatchUrl('short'), null);
});

test('fallback candidates exclude the current video and unsafe or unsupported items', () => {
  const selected = { key: 'AbCdEfGhI_1', type: 'Trailer', provider: 'youtube' };
  const next = { key: 'BcCdEfGhI_2', type: 'Teaser', provider: 'youtube' };
  assert.deepEqual(getPreviewFallbackItems([
    selected,
    next,
    { key: 'unsafe', type: 'Trailer', provider: 'youtube' },
    { key: 'CcCdEfGhI_3', type: 'Movie', provider: 'youtube' },
    { key: 'DcCdEfGhI_4', type: 'Trailer', provider: 'other' },
  ], selected), [next]);
});
