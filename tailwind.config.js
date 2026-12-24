/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{html,ts}",
  ],
  theme: {
    extend: {
      colors: {
        alibaba: {
          // Orange de la marque : logo et aplats sans texte
          orange: '#FF6A00',
          // Même teinte, assez sombre pour porter ou écrire du texte (contraste > 4,5)
          action: '#C44D00',
          press: '#A64100',
          dark: '#0B1E36',
          navy: '#17335A',
        }
      },
      fontSize: {
        xs: ['0.8125rem', '1.2rem'],
      },
      boxShadow: {
        'card': '0 1px 2px rgba(11, 30, 54, 0.06)',
        'elevated': '0 12px 28px -8px rgba(11, 30, 54, 0.22)',
      }
    },
  },
  plugins: [],
}
