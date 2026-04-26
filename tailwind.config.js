/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Spotify brand colors
        primary: '#1DB954',
        
        // Spotify dark palette
        spotify: {
          black: '#000000',
          dark: '#121212',
          surface: '#181818',
          hover: '#282828',
          elevated: '#3E3E3E',
        },
        
        // Keep legacy names for compatibility
        secondary: '#121212',
        tertiary: '#282828',
        
        // Text colors
        'text-primary': '#FFFFFF',
        'text-secondary': '#B3B3B3',
        'text-tertiary': '#535353',
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
      fontFamily: {
        sans: ['Circular', 'Helvetica Neue', 'Helvetica', 'Arial', 'sans-serif'],
      },
    },
  },
  plugins: [],
}