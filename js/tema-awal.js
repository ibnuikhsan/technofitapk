// Dijalankan sebelum halaman digambar supaya mode gelap tidak didahului kilatan putih.
(function () {
  var pilihan = null;
  try { pilihan = localStorage.getItem('tema'); } catch (x) { /* mode pribadi */ }
  var gelap = pilihan ? pilihan === 'gelap' : matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.dataset.tema = gelap ? 'gelap' : 'terang';
  document.querySelector('meta[name=theme-color]').content = gelap ? '#0e0e12' : '#dfdfe4';
})();
