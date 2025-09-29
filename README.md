# Electricity-Forecast-Dashboard

A dashboard for visualizing monthly electricity data and forecasts.

Built with:

* **Bootstrap** – Responsive layout and UI components (via CDN: `bootstrap.min.css`).
* **Chart.js** – For rendering interactive and dynamic charts (via CDN: `chart.js`).
* **noUiSlider** – Interactive range sliders for filtering below each chart (via CDN: `nouislider.min.css` & `nouislider.min.js`).

## Data Requirements

To use your own data, replace the files in the `/data` folder:

* **current.csv** → Must contain:
  * `Datetime`, `Load`, `Temperature`, `Humidity`

* **forecast.csv** → Must contain:
  * `Datetime`, `Forecast_Load`, `Forecast_Temperature`, `Forecast_Humidity`

## Inspiration

The project is inspired by OpenDOSM (https://open.dosm.gov.my/), Malaysia’s National Statistics Organisation open data initiative.
