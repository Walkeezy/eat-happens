import { Archivo, Noto_Sans } from 'next/font/google';

export const notoSans = Noto_Sans({
  variable: '--noto-sans-font',
  subsets: ['latin'],
  display: 'swap',
});

/** The display face for big titles and the podium: Archivo set wide and heavy, like a club jersey or league table. */
export const archivo = Archivo({
  variable: '--archivo-font',
  subsets: ['latin'],
  axes: ['wdth'],
  display: 'swap',
});
