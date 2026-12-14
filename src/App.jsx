import React, { useState, useEffect } from 'react';
import './App.css';

// The key comes from the .env file in your project folder.
const API_KEY = import.meta.env.VITE_COUNTRIES_KEY?.trim();

const FIELDS = "names.common,names.official,codes.alpha_3,capitals,region,subregion,flag.url_png,population,currencies,languages,area,borders";

// Region -> [icon, background theme], like SkyCast's weather themes
const themes = {
  Africa: ["🌍", "africa"],
  Americas: ["🌎", "americas"],
  Antarctic: ["🧊", "antarctic"],
  Asia: ["🌏", "asia"],
  Europe: ["🏰", "europe"],
  Oceania: ["🏝️", "oceania"],
};

const App = () => {
  const [countries, setCountries] = useState([]);
  const [search, setSearch] = useState("");
  const [region, setRegion] = useState("");
  const [selected, setSelected] = useState(null);
  const [sort, setSort] = useState("name");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Load all the countries once, when the website opens.
  useEffect(() => {
    const loadCountries = async () => {
      try {
        if (!API_KEY) {
          throw new Error("No API key found. Check your .env file, then restart npm run dev.");
        }

        let all = [];
        let more = true;

        // The free plan returns up to 100 countries at a time.
        while (more) {
          const response = await fetch(
            `https://api.restcountries.com/countries/v5?limit=100&offset=${all.length}&response_fields=${FIELDS}`,
            { headers: { Authorization: `Bearer ${API_KEY}` } }
          );
          const body = await response.json().catch(() => ({}));

          if (!response.ok || !body.data) {
            const reason = body.errors?.[0]?.message || "The request failed.";
            throw new Error(`${response.status}: ${reason}`);
          }

          all = [...all, ...body.data.objects];
          more = body.data.meta.more;
        }

        all.sort((a, b) => a.names.common.localeCompare(b.names.common));
        setCountries(all);
      } catch (err) {
        setError(
          err.message === "Failed to fetch"
            ? "The request was blocked. Add localhost to your key's allowed origins and check your internet."
            : `Could not load countries. ${err.message}`
        );
      } finally {
        setLoading(false);
      }
    };

    loadCountries();
  }, []);

  const regions = [...new Set(countries.map((c) => c.region).filter(Boolean))].sort();

  const filtered = countries.filter(
    (c) =>
      c.names.common.toLowerCase().includes(search.trim().toLowerCase()) &&
      (region === "" || c.region === region)
  );

  const sorted = [...filtered].sort((a, b) => {
    if (sort === "population") return (b.population || 0) - (a.population || 0);
    if (sort === "area") return (b.area?.kilometers || 0) - (a.area?.kilometers || 0);
    return a.names.common.localeCompare(b.names.common);
  });

  // Numbers and lists for the home page.
  const totalPeople = countries.reduce((sum, c) => sum + (c.population || 0), 0);
  const totalLanguages = new Set(countries.flatMap((c) => c.languages?.map((l) => l.name) || [])).size;
  const mostPeople = [...countries].sort((a, b) => (b.population || 0) - (a.population || 0)).slice(0, 5);

  const showRandom = () => {
    showCountry(countries[Math.floor(Math.random() * countries.length)]);
  };

  const showCountry = (country) => {
    setSelected(country);
    window.scrollTo(0, 0);
  };

  const showAll = () => {
    setSelected(null);
    setSearch("");
    setRegion("");
  };

  const capital = (c) => c.capitals?.map((item) => item.name).join(", ") || "None";

  // The background follows the open country, or the chosen region.
  const theme = themes[selected?.region || region]?.[1] || "world";

  const neighbours = selected
    ? countries.filter((c) => selected.borders?.includes(c.codes.alpha_3))
    : [];

  return (
    <div className={`app ${theme}`}>
      <header className="navbar">
        <button className="logo" onClick={showAll}>🌍 Atlas</button>

        <input
          className="search"
          type="search"
          value={search}
          placeholder="Search for a country..."
          aria-label="Search for a country"
          onChange={(e) => {
            setSearch(e.target.value);
            setSelected(null);
          }}
        />

        <nav>
          <button onClick={showAll}>Home</button>
          <a href="#about">About</a>
        </nav>
      </header>

      {error && <p className="message error">{error}</p>}
      {loading && <p className="message">Loading countries...</p>}

      {selected && (
        <main>
          <button className="pill" onClick={showAll}>← All countries</button>

          <section className="hero">
            <img src={selected.flag.url_png} alt={`Flag of ${selected.names.common}`} />
            <h1>{selected.names.common}</h1>
            <p>{selected.names.official}</p>
            <p>{selected.region}{selected.subregion && ` · ${selected.subregion}`}</p>
          </section>

          <section className="stats">
            <div className="tile">
              <span>Capital</span>
              <strong>{capital(selected)}</strong>
            </div>
            <div className="tile">
              <span>Population</span>
              <strong>{selected.population?.toLocaleString() ?? "Unknown"}</strong>
            </div>
            <div className="tile">
              <span>Area</span>
              <strong>{selected.area?.kilometers?.toLocaleString() ?? "Unknown"} km²</strong>
            </div>
          </section>

          <section className="panel">
            <h3>Currencies</h3>
            <p>{selected.currencies?.map((c) => `${c.name} (${c.code})`).join(", ") || "None"}</p>
            <h3>Languages</h3>
            <p>{selected.languages?.map((l) => l.name).join(", ") || "None"}</p>
          </section>

          <section className="panel">
            <h3>Neighbouring countries</h3>
            {neighbours.length === 0 && <p>No land neighbours.</p>}
            <div className="scroller">
              {neighbours.map((c) => (
                <button key={c.codes.alpha_3} className="neighbour" onClick={() => showCountry(c)}>
                  <img src={c.flag.url_png} alt="" />
                  <span>{c.names.common}</span>
                </button>
              ))}
            </div>
          </section>
        </main>
      )}

      {!selected && !loading && !error && (
        <main>
          <section className="intro">
            <span className="globe">{themes[region]?.[0] || "🌐"}</span>
            <h1>{region ? `Explore ${region}` : "Explore the World"}</h1>
            <p>Flags, capitals, people, money and languages, all in one place.</p>
            <button className="pill solid" onClick={showRandom}>🎲 Surprise me</button>
          </section>

          <section className="stats">
            <div className="tile">
              <span>Countries and territories</span>
              <strong>{countries.length}</strong>
            </div>
            <div className="tile">
              <span>People</span>
              <strong>{(totalPeople / 1e9).toFixed(1)} billion</strong>
            </div>
            <div className="tile">
              <span>Languages listed</span>
              <strong>{totalLanguages}</strong>
            </div>
            <div className="tile">
              <span>Regions</span>
              <strong>{regions.length}</strong>
            </div>
          </section>

          {!search && !region && (
            <section className="panel">
              <h2>Most populated</h2>
              <div className="scroller">
                {mostPeople.map((c, i) => (
                  <button key={c.codes.alpha_3} className="neighbour" onClick={() => showCountry(c)}>
                    <img src={c.flag.url_png} alt="" />
                    <strong>{i + 1}. {c.names.common}</strong>
                    <small>{c.population.toLocaleString()} people</small>
                  </button>
                ))}
              </div>
            </section>
          )}

          <div className="toolbar">
            <div className="scroller">
              {["", ...regions].map((r) => (
                <button
                  key={r}
                  className={r === region ? "pill solid" : "pill"}
                  aria-pressed={r === region}
                  onClick={() => setRegion(r)}
                >
                  {r || "All"}
                </button>
              ))}
            </div>
            <select value={sort} aria-label="Sort countries" onChange={(e) => setSort(e.target.value)}>
              <option value="name">Sort: A to Z</option>
              <option value="population">Sort: Population</option>
              <option value="area">Sort: Area</option>
            </select>
          </div>

          <p>Showing {sorted.length} results</p>

          <section className="list">
            {sorted.map((c) => (
              <button key={c.codes.alpha_3} className="row" onClick={() => showCountry(c)}>
                <img src={c.flag.url_png} alt="" loading="lazy" />
                <strong>{c.names.common}</strong>
                <span>🏛️ {capital(c)}</span>
                <span>👥 {c.population?.toLocaleString() ?? "Unknown"}</span>
                <span>📍 {c.region}</span>
              </button>
            ))}
          </section>
        </main>
      )}

      
<footer className="atlas-footer" id="about">
  <div className="atlas-footer-top">
    <div className="atlas-footer-info">
      <h2>🌍 Atlas</h2>
      <p>
        Discover the world, one country at a time.
        Explore flags, cultures, capitals, people and languages.
      </p>
    </div>

    <div className="atlas-footer-links">
      <h3>Explore</h3>
      <a href="#" onClick={showAll}>Home</a>
      <a href="#about">About Atlas</a>
    </div>

    <div className="atlas-footer-links">
      <h3>Resources</h3>
      <a
        href="https://restcountries.com/"
        target="_blank"
        rel="noopener noreferrer"
      >
        REST Countries API ↗
      </a>

      <a
        href="https://github.com/ayo9995"
        target="_blank"
        rel="noopener noreferrer"
      >
        GitHub Profile ↗
      </a>
    </div>
  </div>

  <div className="atlas-footer-bottom">
    <span>
      © {new Date().getFullYear()} Atlas. All rights reserved.
    </span>

    <span>
      Built by <strong>Aremu Shaban Ayomide</strong>
    </span>
  </div>
</footer>
</div>
  );
};

export default App;
