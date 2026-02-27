const API_KEY = 'YOUR_API_KEY_HERE';
const url = `https://api.themoviedb.org/3/movie/popular?api_key=${API_KEY}`;

fetch(url)
  .then(response => response.json())
  .then(data => {
    console.log('✅ API Key works!');
    console.log('First movie:', data.results[0].title);
  })
  .catch(error => {
    console.error('❌ API Key failed:', error);
  });
