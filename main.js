let labels = [];
let loadForecastMonthly = [], tempForecastMonthly = [], humForecastMonthly = [];
let loadCurrentMonthly = [], tempCurrentMonthly = [], humCurrentMonthly = [];
let datasetElectricity = [], datasetTemperature = [], datasetHumidity = [];
let electricityChart, temperatureChart, humidityChart;
let currentDataset = "electricity";
let currentPage = 1;
const rowsPerPage = 30;

// Update date/time
function updateDateTime() {
  const now = new Date();
  document.getElementById("date").textContent = now.toLocaleDateString("en-GB", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
  document.getElementById("time").textContent = now.toLocaleTimeString("en-GB");
}

// CSV parser
function parseCSV(text) {
  const rows = text.trim().split("\n");
  const headers = rows[0].split(",");
  return rows.slice(1).map(row => {
    const values = row.split(",");
    return Object.fromEntries(headers.map((h, i) => [h.trim(), values[i].trim()]));
  });
}

// Load both CSVs and align all dates
async function loadData() {
  try {
    const [forecastResp, currentResp] = await Promise.all([
      fetch("data/forecast.csv"),
      fetch("data/current.csv")
    ]);

    if (!forecastResp.ok) throw new Error("forecast.csv not found!");
    if (!currentResp.ok) throw new Error("current.csv not found!");

    const [forecastText, currentText] = await Promise.all([forecastResp.text(), currentResp.text()]);
    const forecastData = parseCSV(forecastText);
    const currentData = parseCSV(currentText);

    // Collect all unique dates from both files
    const allDatesSet = new Set([
      ...forecastData.map(d => d.Datetime),
      ...currentData.map(d => d.Datetime)
    ]);
    const allDates = Array.from(allDatesSet).sort();

    // Format labels for display
    labels = allDates.map(d => new Date(d).toLocaleDateString("en-GB", { month: "short", year: "numeric" }));

    // Align data by allDates
    function getValueByDate(data, key, date) {
      const found = data.find(d => d.Datetime === date);
      return found ? parseFloat(found[key]) : null;
    }

    loadForecastMonthly = allDates.map(date => getValueByDate(forecastData, "Forecast_Load", date));
    tempForecastMonthly = allDates.map(date => getValueByDate(forecastData, "Forecast_Temperature", date));
    humForecastMonthly = allDates.map(date => getValueByDate(forecastData, "Forecast_Humidity", date));

    loadCurrentMonthly = allDates.map(date => getValueByDate(currentData, "Load", date));
    tempCurrentMonthly = allDates.map(date => getValueByDate(currentData, "Temperature", date));
    humCurrentMonthly = allDates.map(date => getValueByDate(currentData, "Humidity", date));

    datasetElectricity = labels.map((l, i) => ({ month: l, load: loadCurrentMonthly[i], forecast: loadForecastMonthly[i] }));
    datasetTemperature = labels.map((l, i) => ({ month: l, temp: tempCurrentMonthly[i], forecast: tempForecastMonthly[i] }));
    datasetHumidity = labels.map((l, i) => ({ month: l, hum: humCurrentMonthly[i], forecast: humForecastMonthly[i] }));

    electricityChart = makeChart(document.getElementById('electricityChart'), 'Load');
    temperatureChart = makeChart(document.getElementById('temperatureChart'), 'Temperature');
    humidityChart = makeChart(document.getElementById('humidityChart'), 'Humidity');

    setupSlider(document.getElementById('elecSlider'), document.getElementById('elecRange'), electricityChart, loadCurrentMonthly, loadForecastMonthly);
    setupSlider(document.getElementById('tempSlider'), document.getElementById('tempRange'), temperatureChart, tempCurrentMonthly, tempForecastMonthly);
    setupSlider(document.getElementById('humSlider'), document.getElementById('humRange'), humidityChart, humCurrentMonthly, humForecastMonthly);

    renderDataset();
    updateMode();

    document.getElementById("dashboard").style.display = "block";
  } catch (err) {
    document.getElementById("errorBox").style.display = "block";
    document.getElementById("errorBox").textContent = "Error loading CSV: " + err.message;
  }
}

// Chart.js builder
function makeChart(ctx, label) {
  return new Chart(ctx, {
    type: 'line',
    data: { labels: [], datasets: [
      { label: label + " (Current)", data: [], borderColor: '#007bff', fill: false, spanGaps: true },
      { label: label + " (Forecast)", data: [], borderColor: '#fd7e14', borderDash: [5, 5], fill: false, spanGaps: true }
    ] },
    options: { responsive: true, maintainAspectRatio: false, interaction: { mode: 'index', intersect: false } }
  });
}

// Update chart
function updateChart(chart, current, forecast, minIndex, maxIndex) {
  const mode = document.getElementById("modeSelector").value;
  chart.data.labels = labels.slice(minIndex, maxIndex + 1);
  if (mode === "modeCurrent") {
    chart.data.datasets[0].data = current.slice(minIndex, maxIndex + 1);
    chart.data.datasets[0].hidden = false;
    chart.data.datasets[1].hidden = true;
  } else if (mode === "modeForecast") {
    chart.data.datasets[1].data = forecast.slice(minIndex, maxIndex + 1);
    chart.data.datasets[0].hidden = true;
    chart.data.datasets[1].hidden = false;
  } else {
    chart.data.datasets[0].data = current.slice(minIndex, maxIndex + 1);
    chart.data.datasets[1].data = forecast.slice(minIndex, maxIndex + 1);
    chart.data.datasets[0].hidden = false;
    chart.data.datasets[1].hidden = false;
  }
  chart.update();
}

// Sliders
function setupSlider(sliderElem, rangeElem, chart, current, forecast) {
  noUiSlider.create(sliderElem, { start: [0, labels.length - 1], connect: true, step: 1, range: { min: 0, max: labels.length - 1 } });
  sliderElem.noUiSlider.on('update', function (values) {
    const minIndex = parseInt(values[0]), maxIndex = parseInt(values[1]);
    rangeElem.textContent = `${labels[minIndex]} - ${labels[maxIndex]}`;
    updateChart(chart, current, forecast, minIndex, maxIndex);
  });
}

// Dataset table
function renderDataset() {
  const tableHead = document.getElementById("datasetHeader");
  const tableBody = document.getElementById("datasetTable");
  const query = document.getElementById("datasetSearch").value.toLowerCase();
  tableBody.innerHTML = "";
  let data = [];
  if (currentDataset === "electricity") { data = datasetElectricity; tableHead.innerHTML = "<tr><th>Month</th><th>Load</th><th>Forecast</th></tr>"; }
  if (currentDataset === "temperature") { data = datasetTemperature; tableHead.innerHTML = "<tr><th>Month</th><th>Temp</th><th>Forecast</th></tr>"; }
  if (currentDataset === "humidity") { data = datasetHumidity; tableHead.innerHTML = "<tr><th>Month</th><th>Humidity</th><th>Forecast</th></tr>"; }

  const filtered = data.filter(r => Object.values(r).join(" ").toLowerCase().includes(query));
  const totalPages = Math.ceil(filtered.length / rowsPerPage);
  if (currentPage > totalPages) currentPage = totalPages || 1;
  const start = (currentPage - 1) * rowsPerPage;
  const end = start + rowsPerPage;

  filtered.slice(start, end).forEach(r => {
    tableBody.innerHTML += `<tr>${Object.values(r).map(v => `<td>${v}</td>`).join("")}</tr>`;
  });
  document.getElementById("pageInfo").textContent = `Page ${currentPage} of ${totalPages}`;
  document.getElementById("prevPage").disabled = currentPage === 1;
  document.getElementById("nextPage").disabled = currentPage === totalPages;
}

// Mode update
function updateMode() {
  const mode = document.getElementById('modeSelector').value;
  document.getElementById('accuracyPanel').style.display = (mode === "modeComparison") ? 'block' : 'none';
  document.querySelectorAll('.noUi-target').forEach(slider => {
    const [min, max] = slider.noUiSlider.get().map(v => parseInt(v));
    if (slider === document.getElementById('elecSlider')) updateChart(electricityChart, loadCurrentMonthly, loadForecastMonthly, min, max);
    if (slider === document.getElementById('tempSlider')) updateChart(temperatureChart, tempCurrentMonthly, tempForecastMonthly, min, max);
    if (slider === document.getElementById('humSlider')) updateChart(humidityChart, humCurrentMonthly, humForecastMonthly, min, max);
  });
}

// Download chart
function downloadChart(chart, filename) {
  const a = document.createElement('a');
  a.href = chart.toBase64Image();
  a.download = filename;
  a.click();
}

// Download CSV → always original forecast file
function downloadCSV() {
  const link = document.createElement("a");
  link.href = "data/forecast.csv";
  link.download = "forecast.csv";
  link.click();
}

// Events
document.getElementById("prevPage").addEventListener("click", () => { if (currentPage > 1) { currentPage--; renderDataset(); } });
document.getElementById("nextPage").addEventListener("click", () => { currentPage++; renderDataset(); });
document.getElementById("datasetSearch").addEventListener("input", () => { currentPage = 1; renderDataset(); });
document.getElementById("datasetSelector").addEventListener("change", e => { currentDataset = e.target.value; currentPage = 1; renderDataset(); });
document.getElementById("modeSelector").addEventListener("change", updateMode);

// Init
updateDateTime();
setInterval(updateDateTime, 1000);
loadData();