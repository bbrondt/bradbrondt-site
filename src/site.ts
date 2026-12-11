// One place for the things that change on this site.

// Staging until bradbrondt.com is pointed here. Flip to false at launch:
// it removes the pink "staging preview" bar, the noindex tag and the
// empty video placeholders.
export const STAGING = true;

// VSLs. Drop the file in public/video/ and put its path here.
// An empty `src` hides that spot on the live site (it shows a placeholder on staging).
export const videos = {
  // Hero: a silent loop plays until the visitor taps "Watch with sound",
  // then the full video plays with captions.
  hero: {
    loop: '/video/loop.mp4',
    full: '/video/story.mp4',
    poster: '/video/poster.jpg',
    captions: '/video/story.vtt',
    length: '1:22',
  },
  // Story section: a 16:9 VSL about Brad, under "Built my own."
  story: {
    src: '',
    poster: '',
    captions: '',
    label: 'Watch the story',
  },
};
