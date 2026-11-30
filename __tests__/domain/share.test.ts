import { routeForShare } from '@/features/food/shareRoute';

it('TikTok link in shared text → import and read automatically', () => {
  expect(routeForShare([{ value: 'Check out this recipe! https://vm.tiktok.com/ZMabc123/ #fyp', shareType: 'text', mimeType: 'text/plain' }]))
    .toEqual({ pathname: '/recipes/import', params: { link: 'https://vm.tiktok.com/ZMabc123/', auto: '1' } });
});
it('plain text (a caption) → import with the caption', () => {
  expect(routeForShare([{ value: '200g chicken, 1 cup rice', shareType: 'text' }]))
    .toEqual({ pathname: '/recipes/import', params: { caption: '200g chicken, 1 cup rice', auto: '1' } });
});
it('screenshots and videos → read screen', () => {
  expect(routeForShare([
    { value: 'content://media/1', shareType: 'image', mimeType: 'image/png' },
    { value: 'content://media/2', shareType: 'video', mimeType: 'video/mp4' },
  ])).toEqual({ pathname: '/recipes/read', params: { files: JSON.stringify([{ uri: 'content://media/1', kind: 'image' }, { uri: 'content://media/2', kind: 'video' }]) } });
});
it('nothing usable → null', () => {
  expect(routeForShare([])).toBeNull();
  expect(routeForShare([{ value: 'content://x', shareType: 'audio' }])).toBeNull();
});
