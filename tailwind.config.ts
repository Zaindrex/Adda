import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#14110F',
        cream: '#FFF6E5',
        masala: '#FF4D2E', // chilli red
        haldi: '#FFC93C', // turmeric yellow
        pudina: '#2EC4B6', // mint
        gulabi: '#FF7AC6', // pink
        neel: '#5B6CFF', // indigo
        chai: '#8A5A3B',
      },
      fontFamily: {
        display: ['var(--font-display)', 'system-ui', 'sans-serif'],
        body: ['var(--font-body)', 'system-ui', 'sans-serif'],
        hindi: ['var(--font-hindi)', 'serif'],
      },
      boxShadow: {
        pop: '6px 6px 0 0 #14110F',
        'pop-sm': '3px 3px 0 0 #14110F',
        'pop-lg': '10px 10px 0 0 #14110F',
      },
      keyframes: {
        marquee: { from: { transform: 'translateX(0)' }, to: { transform: 'translateX(-50%)' } },
        wiggle: { '0%,100%': { transform: 'rotate(-3deg)' }, '50%': { transform: 'rotate(3deg)' } },
        floaty: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-10px)' } },
      },
      animation: {
        marquee: 'marquee 35s linear infinite',
        wiggle: 'wiggle 1.2s ease-in-out infinite',
        floaty: 'floaty 4s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}
export default config
