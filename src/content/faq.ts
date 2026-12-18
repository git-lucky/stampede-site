import { contact } from './contact';

export interface FaqItem {
  q: string;
  a: string;
}

export const supportFaq: FaqItem[] = [
  {
    q: 'How do I join a game?',
    a: 'Scan the QR code from your event organizer, or tap the link in your invitation email. Either one opens your game, and from there you\'ll join or create a team. If neither works, your organizer can give you the game code to enter instead.',
  },
  {
    q: 'What is a Tech Captain?',
    a: 'One teammate who drives the app for the group: inviting team members, submitting challenges, and managing team settings. Everyone else on the team can still pitch in from their own device.',
  },
  {
    q: 'Can we play on multiple devices?',
    a: 'Yep. Every teammate can use their own phone. If you need to reinstall or hop devices, your rejoin code gets you right back to your team.',
  },
  {
    q: 'Why won\'t my photo or video upload?',
    a: 'Probably a weak signal. Big video files take longer, so stay on the page while it works. If it still won\'t go, quit and reopen the app; submissions are saved locally and will finish uploading when you\'re back online.',
  },
  {
    q: 'How are points scored?',
    a: 'Every challenge has a point value on its card. Complete it cleanly and you earn those points. Some creative challenges award bonus points, and hosts decide based on effort and originality.',
  },
  {
    q: 'The app wants camera access. Is that required?',
    a: 'Yes, for photo and video challenges. The app only uses your camera when you\'re actively submitting a challenge.',
  },
];

export const troubleshooting: FaqItem[] = [
  {
    q: 'App feels sluggish',
    a: 'Close other apps running in the background and make sure you\'ve got a stable connection. Restarting the app usually does the trick.',
  },
  {
    q: 'Can\'t find your team',
    a: 'Use your rejoin code to hop back in. Lost it? Your Tech Captain or event organizer can share it again.',
  },
  {
    q: 'Submission failed',
    a: 'Check your connection and retry. The submission is saved locally and will upload automatically once you\'re back online.',
  },
  {
    q: 'Want to report a bug?',
    a: `Email ${contact.email} with what happened, the device you're on, and your game code if you have it. We read every one.`,
  },
];
