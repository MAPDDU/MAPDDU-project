let places = [];
let map = null;
const q = document.getElementById("q");
const list = document.getElementById("list");
const result = document.getElementById("result");

fetch("places.json").then(r => r.json()).then(d => {
  places = d.map(p => {
    const [lat, lng] = p["Latitude and longitude"].split(",").map(s => s.trim());
    return {
      name: p["Place name(block name)?"],
      nickname: p["Nick name (A name that people use mostly)?"],
      type: p["Type"],
      lat, lng
    };
  });
}).catch(err => console.error("Could not load places:", err));
function esc(s) {
  return String(s || "").replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
}

function matches(text) {
  return places.filter(p =>
    p.name.toLowerCase().includes(text) ||
    (p.nickname || "").toLowerCase().includes(text)
  );
}

function showResult(p) {
  list.classList.add("hidden");
  q.value = p.name;
  if (map) { map.remove(); map = null; }
  result.innerHTML = `<b>${esc(p.name)}</b><br>${esc(p.nickname)}<br><small>${esc(p.type)}</small><br>
    <button id="route">Show route</button>
    <a href="https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}&travelmode=walking" target="_blank">Open in Google Maps</a>
    <p id="info"></p>
    <div id="map" class="hidden" style="height:300px"></div>`;
  result.classList.remove("hidden");
  document.getElementById("route").addEventListener("click", () => showRoute(p));
}

function showRoute(p) {
  const info = document.getElementById("info");
  const box = document.getElementById("map");
  info.textContent = "Finding your location...";

  navigator.geolocation.getCurrentPosition(async pos => {
    if (!box.isConnected) return; // user searched something else
    const { latitude, longitude, accuracy } = pos.coords;
    const me = [latitude, longitude];
    const dest = [Number(p.lat), Number(p.lng)];

    box.classList.remove("hidden");
    if (map) map.remove();
    const current = map = L.map(box).fitBounds([me, dest], { padding: [30, 30] });
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors"
    }).addTo(current);
    L.circleMarker(me, { color: "blue" }).addTo(current).bindPopup("You");
    L.circleMarker(dest, { color: "red" }).addTo(current).bindPopup(esc(p.name));

    const note = `Location accuracy: about ${Math.round(accuracy)} m.`;
    info.textContent = `Finding the route... ${note}`;

    try {
      const url = `https://routing.openstreetmap.de/routed-foot/route/v1/foot/${longitude},${latitude};${p.lng},${p.lat}?overview=full&geometries=geojson`;
      const data = await (await fetch(url)).json();
      if (current !== map) return;
      const route = data.routes[0];
      const line = L.geoJSON(route.geometry).addTo(current);
      current.fitBounds(line.getBounds(), { padding: [30, 30] });
      info.textContent = `${Math.round(route.distance)} m, about ${Math.ceil(route.duration / 60)} min walk. ${note}`;
    } catch (err) {
      info.textContent = `Could not draw the route. ${note}`;
    }
  }, err => {
    info.textContent = "Location error: " + err.message;
  }, { enableHighAccuracy: true, timeout: 10000 });
}

function doSearch() {
  const text = q.value.trim().toLowerCase();
  const exact = places.find(p =>
    p.name.toLowerCase() === text || (p.nickname || "").toLowerCase() === text
  );
  const found = matches(text);
  if (exact) showResult(exact);
  else if (found.length === 1) showResult(found[0]);
}

q.addEventListener("input", () => {
  result.classList.add("hidden");
  const text = q.value.trim().toLowerCase();
  if (!text) { list.classList.add("hidden"); return; }
  const found = matches(text);
  list.innerHTML = found.map(p =>
    `<div data-i="${places.indexOf(p)}">${esc(p.name)} <small>${esc(p.nickname)}</small></div>`
  ).join("");
  list.classList.toggle("hidden", found.length === 0);
});

list.addEventListener("click", e => {
  const d = e.target.closest("div[data-i]");
  if (d) showResult(places[d.dataset.i]);
});

q.addEventListener("keydown", e => { if (e.key === "Enter") doSearch(); });
document.getElementById("go").addEventListener("click", doSearch);