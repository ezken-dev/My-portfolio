export const PROOF_URL = 'https://theproofapp.netlify.app';

export const PROOF_STEPS = [
  { img: 'recording', title: 'Press one button.', text: 'PROOF listens to the whole lecture and saves the slides as they appear.' },
  { img: 'transcript', title: 'It writes every word.', text: 'The whole class, typed out and searchable, with nothing sent to a server.' },
  { img: 'ask', title: 'Ask, and get the proof.', text: 'ChuChu answers with the minute it was said. Click it and hear your lecturer say it.' },
  { img: 'quiz', title: 'Then get tested on it.', text: 'Notes, flash cards and quizzes, all made from your own lecture.' }
];

export const PROOF_FACTS = [
  ['17,000', 'lines of code, about, from the Rust engine to the last button'],
  ['69', 'automatic tests that watch over the engine'],
  ['0 of 70', 'antivirus programs found a problem in version 0.2.1'],
  ['5', 'sizes of ChuChu, so an old laptop gets one that fits']
];

export const STATIONS = [
  { f: 89.3, clip: 'b', name: 'He is already in the room.' },
  { f: 99.1, clip: 'c', name: 'The lab is still broadcasting.' },
  { f: 105.9, clip: 'd', name: 'Do not let it finish the song.' }
];
export const DF_STILLS = ['57', '79', '52', '72', '44', '40', '88'];

export const MOODS = [
  { name: 'Shibuya Night', tint: '#d0308f' },
  { name: 'Harajuku Dusk', tint: '#ff6a2a' },
  { name: 'Overcast Morning', tint: '#6f8fae' },
  { name: 'Rainy Shutoko', tint: '#2a6fff' },
  { name: 'Midnight Snow', tint: '#8fb8ff' }
];

export interface Film { id: string; title: string; text: string; w: number; h: number; full?: string }
export const FILMS: Film[] = [
  { id: 'linkedin', title: 'Meet PROOF', text: 'The whole app in 74 seconds, in one 3D room.', w: 4, h: 5, full: '/media/films/linkedin-full.mp4' },
  { id: 'dot', title: 'One little dot', text: 'How ChuChu came to life, told in 2D.', w: 9, h: 16, full: '/media/films/dot-full.mp4' },
  { id: 'hermann', title: 'Hermann', text: 'A true story about why everyone forgets.', w: 9, h: 16 },
  { id: 'scroll', title: 'Don’t scroll', text: 'Clay stop motion. ChuChu begs you to stay.', w: 9, h: 16 },
  { id: 'promo', title: 'The promo', text: 'Kinetic type, one joke every two seconds.', w: 16, h: 9, full: 'https://youtu.be/ic0ZxyBDql0' },
  { id: 'open', title: 'Don’t open', text: 'A horror short with real light on painted frames.', w: 9, h: 16 },
  { id: 'town', title: 'In this town', text: 'A little 3D town with a test on Friday.', w: 9, h: 16 },
  { id: 'chuchu', title: 'ChuChuuuu!', text: 'An ink comic filmed in one uncut shot.', w: 9, h: 16 },
  { id: 'rifat', title: 'The wild Rifat', text: 'A wildlife documentary about me, in clay.', w: 9, h: 16 },
  { id: 'bangla', title: 'Rickshaw art', text: 'A Bangla reel painted like the back of a rickshaw.', w: 9, h: 16 }
];
