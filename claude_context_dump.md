# InfoVis Exercise 1 & 2 — Full Implementation Context

You are helping me prepare for a 30-minute multiple-choice exam about my InfoVis course implementation. The exam tests whether I genuinely understand my own code — not just what it does, but WHY I made each decision. Questions will be about code snippets, library choices, data flow, and design reasoning.

Below is my COMPLETE code for both exercises. When I ask you a question, answer based on THIS code.

---

## ASSIGNMENT OVERVIEW

**Exercise 1**: Python notebook — load a CSV of World Bank agricultural/rural development indicators, clean data (remove aggregates, impute missing values), visualize twice with two different libraries, save clean CSV.

**Exercise 2**: Flask + d3.js web app — load the clean CSV on the server, filter to 49 countries, compute PCA, send data to client via Jinja2, render an interactive choropleth map + PCA scatterplot + time-series line chart with fully coordinated views (hover linking, click selection, brushing, year slider, indicator dropdown).

**Dataset**: World Bank "Agriculture & Rural Development" indicators. ~215 countries, years 1960–2020, ~52 numeric indicator columns (GDP per capita, population, agricultural land %, employment in agriculture %, etc.)

---

## EXERCISE 1 — JUPYTER NOTEBOOK (Exercise1-4.ipynb)

### Cell 1 (Code) — Data Loading, Cleaning, Imputation

```python
import pandas as pd

# Read the CSV
# - na_values='NA': treat the string "NA" as NaN (Excel preprocessing left "NA" strings)
# - The file uses comma separator and some column names contain commas wrapped in quotes
#   which pandas handles automatically
df = pd.read_csv('agriRuralDevelopment.csv', na_values='NA')

# Quick sanity check
print(df.shape)        # (13908, 55)
print(df.head(2))
print(df.dtypes)

# ── 2. REMOVE AGGREGATED / NON-COUNTRY ROWS ──────────────────────────────────
wb_aggregates = [
    'Arab World', 'Caribbean small states', 'Central Europe and the Baltics',
    'East Asia & Pacific', 'Europe & Central Asia', 'European Union',
    'Latin America & Caribbean', 'Middle East & North Africa',
    'North America', 'Small states', 'South Asia', 'Sub-Saharan Africa', 'World'
]

df = df[~df['Country Name'].isin(wb_aggregates)].copy()

print(df.shape)
print(df['Country Name'].nunique())

# ── 3. IMPUTATION ────────────────────────────────────────────────────────────
from sklearn.impute import SimpleImputer
import numpy as np

# Separate numeric columns
numeric_cols = df.select_dtypes(include=[np.number]).columns.tolist()

# Median imputation - robust to outliers, appropriate for skewed economic data
imputer = SimpleImputer(strategy='median')
df[numeric_cols] = imputer.fit_transform(df[numeric_cols])

# Verify
print('Missing values after imputation:', df[numeric_cols].isnull().sum().sum())
print(df.shape)
```

### Cell 2 (Markdown) — Visualization 1 Explanation

> **Visualization 1: GDP per Capita Trends Over Time (matplotlib)**
>
> This line chart shows the evolution of GDP per capita (current US$) from 1960 to 2019 for a selection of countries representing different income levels: USA, Germany, Brazil, China, India, and Nigeria.
>
> I chose a line chart because this data is temporal — the x-axis is ordered time, and a line chart makes trends and relative differences immediately visible. Following Tufte's data-ink ratio principle, the chart uses no background color, no gridline fill, and minimal decoration.
>
> The visualization confirms the known divergence between high-income and low-income countries over the past 60 years, while also showing China's dramatic rise after 1990.

### Cell 3 (Code) — Visualization 1: Matplotlib Line Chart

```python
import matplotlib.pyplot as plt

countries = ['United States', 'Germany', 'Brazil', 'China', 'India', 'Nigeria']
col = 'GDP per capita (current US$)'

fig, ax = plt.subplots(figsize=(12, 5))

for country in countries:
    subset = df[(df['Country Name'] == country) & (df['year'] <= 2019)]
    ax.plot(subset['year'], subset[col], label=country, linewidth=1.8)

ax.set_title('GDP per Capita Over Time (1960–2019)', fontsize=13)
ax.set_xlabel('Year')
ax.set_ylabel('GDP per Capita (current US$)')
ax.legend()
ax.spines['top'].set_visible(False)
ax.spines['right'].set_visible(False)

plt.tight_layout()
plt.show()
```

### Cell 4 (Markdown) — Visualization 2 Explanation

> **Visualization 2: Agricultural Employment Distribution by Decade (seaborn)**
>
> This box plot shows the distribution of employment in agriculture (% of total employment) across all 215 countries, grouped by decade. The data is filtered to start from 1991 as the ILO employment indicator was not collected before that year — earlier decades contained only imputed values with no real observations, which would be misleading to display.
>
> I chose a box plot because it simultaneously shows the median, spread, and outliers of the distribution in a compact form with a high data-ink ratio. A bar chart of averages alone would hide the large variance between countries, which is exactly the lesson from Anscombe's Quartet shown in the lecture — summary statistics alone are not enough to understand the data.
>
> The plot shows that the median agricultural employment stays relatively stable around 23-25% across all decades, however the box height narrows over time, meaning that countries are becoming more similar to each other. The outlier points above 85-90% represent least-developed economies where the vast majority of the population works in subsistence agriculture.

### Cell 5 (Code) — Visualization 2: Seaborn Box Plot

```python
import seaborn as sns

col2 = 'Employment in agriculture (% of total employment) (modeled ILO estimate)'

df['decade'] = (df['year'] // 10 * 10).astype(int).astype(str) + 's'
df_agri = df[df['year'] >= 1991]

fig, ax = plt.subplots(figsize=(12, 5))

sns.boxplot(data=df_agri, x='decade', y=col2, ax=ax,
            color='steelblue', flierprops={'markersize': 2, 'alpha': 0.4})

ax.set_title('Agricultural Employment Distribution by Decade (1991-2020)', fontsize=13)
ax.set_xlabel('Decade')
ax.set_ylabel('Employment in Agriculture (% of total)')
ax.spines['top'].set_visible(False)
ax.spines['right'].set_visible(False)

plt.tight_layout()
plt.show()
```

### Cell 6 (Code) — Save Clean CSV

```python
df.to_csv('agriRuralDevelopment_clean.csv', index=False)

df_check = pd.read_csv('agriRuralDevelopment_clean.csv')
print(df_check.shape)
print(df_check.isnull().sum().sum())
```

---

## EXERCISE 2 — FLASK + D3.JS WEB APP

### File Structure

```
InfoVisExercise2/
├── app.py                          # Flask backend (Python)
├── agriRuralDevelopment_clean.csv   # Clean data from Exercise 1
├── requirements.txt                # Flask, pandas, numpy, scikit-learn
├── templates/
│   └── index.html                  # Jinja2 HTML template
└── static/
    ├── data/
    │   └── world-topo.json         # TopoJSON world map
    ├── js/
    │   ├── coordination.js         # Shared state manager (Observer pattern)
    │   ├── map.js                  # Choropleth map (d3)
    │   ├── scatterplot.js          # PCA scatterplot with brushing (d3)
    │   └── linechart.js            # Time-series line chart (d3)
    └── styles/
        └── style.css               # CSS styles
```

---

### app.py — Flask Backend

```python
from flask import Flask, render_template
import json
import pandas as pd
import numpy as np
from sklearn.preprocessing import StandardScaler
from sklearn.decomposition import PCA

app = Flask(__name__)

# ensure that we can reload when we change the HTML / JS for debugging
app.config['SEND_FILE_MAX_AGE_DEFAULT'] = 0
app.config['TEMPLATES_AUTO_RELOAD'] = True

COUNTRIES = [
    'Afghanistan', 'Albania', 'Algeria', 'Angola', 'Argentina', 'Armenia',
    'Australia', 'Austria', 'Azerbaijan', 'Brazil', 'Bulgaria', 'Cameroon',
    'Chile', 'China', 'Colombia', 'Croatia', 'Cuba', 'Cyprus',
    'Czech Republic', 'Ecuador', 'Egypt, Arab Rep.', 'Eritrea', 'Ethiopia',
    'France', 'Germany', 'Ghana', 'Greece', 'India', 'Indonesia',
    'Iran, Islamic Rep.', 'Iraq', 'Ireland', 'Italy', 'Japan', 'Jordan',
    'Kazakhstan', 'Kenya', 'Lebanon', 'Malta', 'Mexico', 'Morocco',
    'Pakistan', 'Peru', 'Philippines', 'Russian Federation',
    'Syrian Arab Republic', 'Tunisia', 'Turkey', 'Ukraine'
]


def load_and_filter_data():
    """Task 1: Load CSV and filter to COUNTRIES list."""
    df = pd.read_csv('agriRuralDevelopment_clean.csv')
    df = df[df['Name'].isin(COUNTRIES)]
    return df


def compute_pca(df):
    """Task 2: Compute PCA on the most recent year's data."""
    # Get the most recent year
    max_year = df['Year'].max()
    df_recent = df[df['Year'] == max_year].copy()

    # Get indicator columns (everything except Name, Code, Year)
    indicator_cols = [c for c in df.columns if c not in ['Name', 'Code', 'Year']]

    # Extract features and handle missing values
    X = df_recent[indicator_cols].values.astype(float)
    # Fill NaN with column means
    col_means = np.nanmean(X, axis=0)
    for i in range(X.shape[1]):
        mask = np.isnan(X[:, i])
        X[mask, i] = col_means[i]

    # Scale features
    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)

    # Run PCA
    pca = PCA(n_components=2)
    coords = pca.fit_transform(X_scaled)

    pca_result = {
        'countries': df_recent['Name'].tolist(),
        'codes': df_recent['Code'].tolist(),
        'coords': coords.tolist(),
        'explained_variance': pca.explained_variance_ratio_.tolist()
    }
    return pca_result


@app.route('/')
def data():
    # Task 1: Load and filter data
    df = load_and_filter_data()

    # Get indicator column names
    indicators = [c for c in df.columns if c not in ['Name', 'Code', 'Year']]

    # Convert full dataset to list of records
    full_data = df.to_dict(orient='records')

    # Task 2: Compute PCA
    pca_data = compute_pca(df)

    return render_template(
        "index.html",
        data=json.dumps(full_data),
        pca_data=json.dumps(pca_data),
        indicators=json.dumps(indicators)
    )


if __name__ == '__main__':
    app.run()
```

---

### templates/index.html — Jinja2 Template

```html
<!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="UTF-8">
    <title>InfoVis VU 2026 - Exercise 2</title>

    <link rel="stylesheet" type="text/css" href="{{url_for('static',filename='styles/style.css')}}">

    <script src="https://d3js.org/d3.v5.min.js"></script>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/topojson/3.0.0/topojson.min.js"></script>
    <script src="{{url_for('static',filename='js/coordination.js')}}"></script>
    <script src="{{url_for('static',filename='js/map.js')}}"></script>
    <script src="{{url_for('static',filename='js/scatterplot.js')}}"></script>
    <script src="{{url_for('static',filename='js/linechart.js')}}"></script>

</head>

<body>

    <h1>InfoVis VU 2026 - Exercise 2</h1>
    <p>Sample Solution - AG</p>


    <div id="main_container" class="main_container">
        <div class="container_l">
            <svg id="svg_map"></svg>
        </div>
        <div class="container_r">
            <p></p>
            <svg id="svg_plot"></svg>
        </div>
    </div>

    <div id="dropdown_div" class="dd_container">
        <label>Indicator:</label>
        <select id="indicator_change" class="dropdown"></select>

        <label style="margin-left: 20px;">Year:</label>
        <span id="year_label" style="margin-left: 5px; font-weight: bold;">2020</span>
        <input type="range" id="year_slider" min="1960" max="2020" value="2020" step="1"
            style="margin-left: 10px; width: 300px;">
    </div>
    <div id="svg_line_plot" class="svg_line_plot">

    </div>


    <script>
        // Parse data from Flask template
        let data = {{ data | safe }};
        let pcaData = {{ pca_data | safe }};
        let indicators = {{ indicators | safe }};

        // Initialize coordination system
        initCoordination(data, pcaData, indicators);

        // Initialize views
        initMap();
        initScatterplot(pcaData);
        initLineChart();
    </script>

</body>

</html>
```

---

### static/js/coordination.js — Shared State Manager

```javascript
/**
 * coordination.js — Shared interaction state manager for coordinated views.
 *
 * Central state object that all views read from and write to.
 * Uses a callback-based notification system so views update
 * without full redraws (d3 enter/update pattern).
 */

let state = {
    selectedIndicator: null,
    selectedYear: 2020,
    hoveredCountry: null,
    selectedCountries: [],   // countries selected via click or brush
    brushActive: false,
    allData: [],
    pcaData: null,
    indicators: []
};

// registered listener callbacks
let listeners = {
    indicatorChange: [],
    yearChange: [],
    hoverChange: [],
    selectionChange: []
};

/**
 * Register a callback for a specific event type.
 */
function onStateChange(eventType, callback) {
    if (listeners[eventType]) {
        listeners[eventType].push(callback);
    }
}

/**
 * Notify all listeners of a specific event type.
 */
function notifyListeners(eventType) {
    if (listeners[eventType]) {
        listeners[eventType].forEach(function (cb) { cb(state); });
    }
}

/**
 * Set the hovered country and notify listeners.
 */
function setHoveredCountry(countryName) {
    state.hoveredCountry = countryName;
    notifyListeners('hoverChange');
}

/**
 * Set selected countries (from click or brush) and notify listeners.
 */
function setSelectedCountries(countries) {
    state.selectedCountries = countries;
    notifyListeners('selectionChange');
}

/**
 * Add a single country to selection (toggle).
 */
function toggleCountrySelection(countryName) {
    let idx = state.selectedCountries.indexOf(countryName);
    if (idx >= 0) {
        state.selectedCountries.splice(idx, 1);
    } else {
        state.selectedCountries.push(countryName);
    }
    state.brushActive = false;
    notifyListeners('selectionChange');
}

/**
 * Set selected indicator and notify listeners.
 */
function setSelectedIndicator(indicator) {
    state.selectedIndicator = indicator;
    notifyListeners('indicatorChange');
}

/**
 * Set selected year and notify listeners.
 */
function setSelectedYear(year) {
    state.selectedYear = year;
    notifyListeners('yearChange');
}

/**
 * Initialize the coordination system: set up dropdown + slider events.
 */
function initCoordination(allData, pcaData, indicators) {
    state.allData = allData;
    state.pcaData = pcaData;
    state.indicators = indicators;

    // Default indicator
    state.selectedIndicator = indicators[0];

    // Populate indicator dropdown
    let dropdown = d3.select('#indicator_change');
    dropdown.selectAll('option')
        .data(indicators)
        .enter()
        .append('option')
        .attr('value', function (d) { return d; })
        .text(function (d) { return d; });

    dropdown.on('change', function () {
        setSelectedIndicator(this.value);
    });

    // Year slider
    let slider = d3.select('#year_slider');
    let yearLabel = d3.select('#year_label');

    slider.on('input', function () {
        let year = +this.value;
        yearLabel.text(year);
        setSelectedYear(year);
    });

    // Set initial year label
    yearLabel.text(state.selectedYear);
}

/**
 * Helper: get data for a specific country, indicator, across all years.
 */
function getTimeSeries(countryName, indicator) {
    return state.allData
        .filter(function (d) { return d.Name === countryName; })
        .map(function (d) { return { year: d.Year, value: d[indicator] }; })
        .sort(function (a, b) { return a.year - b.year; });
}

/**
 * Helper: get data for a specific year.
 */
function getDataForYear(year) {
    return state.allData.filter(function (d) { return d.Year === year; });
}

/**
 * Helper: get country code from name.
 */
function getCountryCode(countryName) {
    let record = state.allData.find(function (d) { return d.Name === countryName; });
    return record ? record.Code : null;
}
```

---

### static/js/map.js — Choropleth World Map

```javascript
/**
 * map.js — Choropleth world map with interactive highlighting.
 *
 * Task 4: Color countries by selected indicator/year.
 * Task 5: Hover linking with scatterplot, click for line chart.
 * Task 6: Respond to brush/indicator/year changes.
 */

let mapWidth = 800;
let mapHeight = 500;
let mapSvg = null;
let mapPaths = null;
let mapProjection = null;
let mapPathGenerator = null;
let mapFeatures = null;
let mapColorScale = null;
let mapTooltip = null;

function initMap() {
    // Create tooltip
    mapTooltip = d3.select('body').append('div')
        .attr('class', 'tooltip')
        .style('opacity', 0);

    // Load world map
    d3.json("../static/data/world-topo.json").then(function (countries) {
        mapProjection = d3.geoEqualEarth()
            .scale(180)
            .translate([mapWidth / 2, mapHeight / 2]);

        mapPathGenerator = d3.geoPath()
            .projection(mapProjection);

        mapSvg = d3.select("#svg_map")
            .attr("width", mapWidth)
            .attr("height", mapHeight);

        mapFeatures = topojson.feature(countries, countries.objects.countries).features;

        // Draw map paths
        mapPaths = mapSvg.append("g")
            .selectAll('path')
            .data(mapFeatures)
            .enter().append('path')
            .attr('d', mapPathGenerator)
            .attr('stroke', 'black')
            .attr('stroke-width', 0.5)
            .attr('fill', '#ddd')
            .attr('class', 'country')
            .on('mouseover', function (d) {
                handleMapHover(d3.event, d, true);
            })
            .on('mouseout', function (d) {
                handleMapHover(d3.event, d, false);
            })
            .on('click', function (d) {
                handleMapClick(d3.event, d);
            });

        // Register for coordination events
        onStateChange('indicatorChange', function () { updateMapColors(); });
        onStateChange('yearChange', function () { updateMapColors(); });
        onStateChange('hoverChange', function () { updateMapHighlight(); });
        onStateChange('selectionChange', function () { updateMapHighlight(); });

        // Initial coloring
        updateMapColors();
    });
}

/**
 * Update choropleth coloring based on current indicator and year.
 * Uses enter/update pattern — only changes fill, no redraw.
 */
function updateMapColors() {
    if (!mapPaths) return;

    let indicator = state.selectedIndicator;
    let year = state.selectedYear;
    let yearData = getDataForYear(year);

    // Build lookup: country code -> value
    let valueLookup = {};
    let countryNameLookup = {};
    yearData.forEach(function (d) {
        valueLookup[d.Code] = d[indicator];
        countryNameLookup[d.Code] = d.Name;
    });

    // Compute extent for color scale
    let values = yearData.map(function (d) { return d[indicator]; }).filter(function (v) { return v != null && !isNaN(v); });
    let extent = d3.extent(values);

    mapColorScale = d3.scaleSequential(d3.interpolateBlues)
        .domain(extent[0] !== undefined ? extent : [0, 1]);

    // Update fill colors (enter/update — only changes attributes)
    mapPaths
        .transition()
        .duration(300)
        .attr('fill', function (d) {
            let code = d.properties.id;
            let val = valueLookup[code];
            if (val != null && !isNaN(val)) {
                return mapColorScale(val);
            }
            return '#ddd';
        });
}

/**
 * Update map highlighting based on hovered/selected countries.
 */
function updateMapHighlight() {
    if (!mapPaths) return;

    let hovered = state.hoveredCountry;
    let selected = state.selectedCountries;

    // Build set of selected country codes
    let selectedCodes = new Set();
    selected.forEach(function (name) {
        let code = getCountryCode(name);
        if (code) selectedCodes.add(code);
    });

    // Get hovered country code
    let hoveredCode = hovered ? getCountryCode(hovered) : null;

    mapPaths
        .attr('stroke-width', function (d) {
            let code = d.properties.id;
            if (code === hoveredCode) return 2.5;
            if (selectedCodes.has(code)) return 2;
            return 0.5;
        })
        .attr('stroke', function (d) {
            let code = d.properties.id;
            if (code === hoveredCode) return 'red';
            if (selectedCodes.has(code)) return '#ff6600';
            return 'black';
        })
        .attr('opacity', function (d) {
            let code = d.properties.id;
            // If there are selections or hover, dim non-selected countries
            if ((selected.length > 0 || hovered) && code !== hoveredCode && !selectedCodes.has(code)) {
                // Only dim countries that are in our dataset
                let yearData = getDataForYear(state.selectedYear);
                let inDataset = yearData.some(function (r) { return r.Code === code; });
                if (inDataset) return 0.4;
            }
            return 1;
        });
}

/**
 * Handle mouse hover on map country.
 */
function handleMapHover(event, d, isEnter) {
    let code = d.properties.id;
    let countryName = d.properties.admin;

    // Find matching country name in our data
    let yearData = getDataForYear(state.selectedYear);
    let match = yearData.find(function (r) { return r.Code === code; });

    if (isEnter && match) {
        setHoveredCountry(match.Name);

        // Show tooltip with all indicator values
        let tooltipHtml = '<strong>' + match.Name + '</strong><br/>';
        let indicator = state.selectedIndicator;
        // Show key indicators
        let keyCols = [
            'Access to electricity (% of population)',
            'Agricultural irrigated land (% of total agricultural land)',
            'Agricultural land (% of land area)',
            'Average precipitation in depth (mm per year)',
            'Employment in agriculture (% of total employment) (modeled ILO estimate)',
            'GDP per capita (current US$)',
            'Land area (sq. km)',
            'Population, total'
        ];
        keyCols.forEach(function (col) {
            if (match[col] != null && !isNaN(match[col])) {
                let val = Math.round(match[col] * 10) / 10;
                tooltipHtml += col + ': ' + val + '<br/>';
            }
        });

        mapTooltip
            .html(tooltipHtml)
            .style('opacity', 1)
            .style('left', (event.pageX + 15) + 'px')
            .style('top', (event.pageY - 30) + 'px');
    } else {
        setHoveredCountry(null);
        mapTooltip.style('opacity', 0);
    }
}

/**
 * Handle click on map country — select/deselect for line chart.
 */
function handleMapClick(event, d) {
    let code = d.properties.id;
    let yearData = getDataForYear(state.selectedYear);
    let match = yearData.find(function (r) { return r.Code === code; });

    if (match) {
        toggleCountrySelection(match.Name);
    }
}
```

---

### static/js/scatterplot.js — PCA Scatterplot with Brushing

```javascript
/**
 * scatterplot.js — PCA 2D scatterplot with brushing.
 *
 * Task 3: Render PCA results as labeled dots.
 * Task 5: Hover linking with map.
 * Task 6: d3.brush for rectangular selection.
 */

let scatterWidth = 450;
let scatterHeight = 450;
let scatterMargin = { top: 30, right: 30, bottom: 50, left: 60 };
let scatterSvg = null;
let scatterDots = null;
let scatterLabels = null;
let scatterXScale = null;
let scatterYScale = null;
let scatterBrush = null;
let scatterData = null;

function initScatterplot(pcaData) {
    let plotWidth = scatterWidth - scatterMargin.left - scatterMargin.right;
    let plotHeight = scatterHeight - scatterMargin.top - scatterMargin.bottom;

    scatterSvg = d3.select("#svg_plot")
        .attr("width", scatterWidth)
        .attr("height", scatterHeight);

    let g = scatterSvg.append("g")
        .attr("transform", "translate(" + scatterMargin.left + "," + scatterMargin.top + ")")
        .attr("class", "scatter-group");

    // Prepare data
    scatterData = pcaData.countries.map(function (name, i) {
        return {
            name: name,
            code: pcaData.codes[i],
            x: pcaData.coords[i][0],
            y: pcaData.coords[i][1]
        };
    });

    // Scales
    let xExtent = d3.extent(scatterData, function (d) { return d.x; });
    let yExtent = d3.extent(scatterData, function (d) { return d.y; });
    let xPad = (xExtent[1] - xExtent[0]) * 0.1;
    let yPad = (yExtent[1] - yExtent[0]) * 0.1;

    scatterXScale = d3.scaleLinear()
        .domain([xExtent[0] - xPad, xExtent[1] + xPad])
        .range([0, plotWidth]);

    scatterYScale = d3.scaleLinear()
        .domain([yExtent[0] - yPad, yExtent[1] + yPad])
        .range([plotHeight, 0]);

    // Axes
    let xAxis = d3.axisBottom(scatterXScale).ticks(6);
    let yAxis = d3.axisLeft(scatterYScale).ticks(6);

    g.append("g")
        .attr("class", "axis x-axis")
        .attr("transform", "translate(0," + plotHeight + ")")
        .call(xAxis);

    g.append("g")
        .attr("class", "axis y-axis")
        .call(yAxis);

    // Axis labels
    let ev = pcaData.explained_variance;
    g.append("text")
        .attr("class", "axis-label")
        .attr("x", plotWidth / 2)
        .attr("y", plotHeight + 40)
        .attr("text-anchor", "middle")
        .style("font-size", "12px")
        .text("PC1 (" + (ev[0] * 100).toFixed(1) + "% variance)");

    g.append("text")
        .attr("class", "axis-label")
        .attr("x", -plotHeight / 2)
        .attr("y", -45)
        .attr("text-anchor", "middle")
        .attr("transform", "rotate(-90)")
        .style("font-size", "12px")
        .text("PC2 (" + (ev[1] * 100).toFixed(1) + "% variance)");

    // Title
    g.append("text")
        .attr("class", "title")
        .attr("x", plotWidth / 2)
        .attr("y", -10)
        .attr("text-anchor", "middle")
        .style("font-size", "14px")
        .style("font-weight", "bold")
        .text("PCA Scatterplot");

    // Draw dots
    scatterDots = g.selectAll(".scatter-dot")
        .data(scatterData, function (d) { return d.name; })
        .enter()
        .append("circle")
        .attr("class", "scatter-dot")
        .attr("cx", function (d) { return scatterXScale(d.x); })
        .attr("cy", function (d) { return scatterYScale(d.y); })
        .attr("r", 5)
        .attr("fill", "#555")
        .attr("stroke", "#333")
        .attr("stroke-width", 0.5)
        .style("cursor", "pointer");

    // Draw labels
    scatterLabels = g.selectAll(".scatter-label")
        .data(scatterData, function (d) { return d.name; })
        .enter()
        .append("text")
        .attr("class", "scatter-label")
        .attr("x", function (d) { return scatterXScale(d.x) + 7; })
        .attr("y", function (d) { return scatterYScale(d.y) + 3; })
        .style("font-size", "9px")
        .style("fill", "#333")
        .style("pointer-events", "none")
        .text(function (d) { return d.name; });

    // Brush — on top; we handle hover via mousemove on the brush overlay
    scatterBrush = d3.brush()
        .extent([[0, 0], [plotWidth, plotHeight]])
        .on("start", function () { handleBrushStart(); })
        .on("brush", function () { handleBrush(); })
        .on("end", function () { handleBrushEnd(); });

    let brushGroup = g.append("g")
        .attr("class", "brush")
        .call(scatterBrush);

    // Add mousemove on the brush overlay for hover detection
    brushGroup.select(".overlay")
        .on("mousemove", function () {
            let [mx, my] = d3.mouse(this);
            let closest = null;
            let minDist = 15;
            scatterData.forEach(function (d) {
                let cx = scatterXScale(d.x);
                let cy = scatterYScale(d.y);
                let dist = Math.sqrt((mx - cx) * (mx - cx) + (my - cy) * (my - cy));
                if (dist < minDist) {
                    minDist = dist;
                    closest = d;
                }
            });
            setHoveredCountry(closest ? closest.name : null);
        })
        .on("mouseout", function () {
            setHoveredCountry(null);
        })
        .on("click", function () {
            let [mx, my] = d3.mouse(this);
            let closest = null;
            let minDist = 15;
            scatterData.forEach(function (d) {
                let cx = scatterXScale(d.x);
                let cy = scatterYScale(d.y);
                let dist = Math.sqrt((mx - cx) * (mx - cx) + (my - cy) * (my - cy));
                if (dist < minDist) {
                    minDist = dist;
                    closest = d;
                }
            });
            if (closest) {
                toggleCountrySelection(closest.name);
            }
        });

    // Register for coordination events
    onStateChange('hoverChange', updateScatterHighlight);
    onStateChange('selectionChange', updateScatterHighlight);
    onStateChange('indicatorChange', updateScatterStyle);
    onStateChange('yearChange', updateScatterStyle);

    // Initial styling
    updateScatterStyle();
}

/**
 * Handle brush start — track that brush was initiated.
 */
let brushWasDragged = false;

function handleBrushStart() {
    brushWasDragged = false;
}

/**
 * Handle brush event — find countries inside brush rectangle.
 */
function handleBrush() {
    if (!d3.event.selection) return;
    brushWasDragged = true;

    let [[x0, y0], [x1, y1]] = d3.event.selection;

    let brushed = scatterData.filter(function (d) {
        let cx = scatterXScale(d.x);
        let cy = scatterYScale(d.y);
        return cx >= x0 && cx <= x1 && cy >= y0 && cy <= y1;
    });

    let names = brushed.map(function (d) { return d.name; });
    state.brushActive = true;
    setSelectedCountries(names);
}

/**
 * Handle brush end — if brush was dragged and then cleared, reset selection.
 */
function handleBrushEnd() {
    if (!d3.event.selection && brushWasDragged) {
        state.brushActive = false;
        setSelectedCountries([]);
        brushWasDragged = false;
    }
}

/**
 * Update scatterplot dot highlighting.
 */
function updateScatterHighlight() {
    if (!scatterDots) return;

    let hovered = state.hoveredCountry;
    let selected = state.selectedCountries;
    let hasSelection = selected.length > 0 || hovered;

    scatterDots
        .attr("r", function (d) {
            if (d.name === hovered) return 8;
            if (selected.indexOf(d.name) >= 0) return 7;
            return 5;
        })
        .attr("fill", function (d) {
            if (d.name === hovered) return "red";
            if (selected.indexOf(d.name) >= 0) return "#ff6600";
            return d._indicatorColor || "#555";
        })
        .attr("stroke", function (d) {
            if (d.name === hovered) return "darkred";
            if (selected.indexOf(d.name) >= 0) return "#cc5500";
            return d._indicatorStroke || "#333";
        })
        .attr("stroke-width", function (d) {
            if (d.name === hovered || selected.indexOf(d.name) >= 0) return 2;
            return 0.5;
        })
        .attr("opacity", function (d) {
            if (hasSelection && d.name !== hovered && selected.indexOf(d.name) < 0) return 0.3;
            return 1;
        });

    scatterLabels
        .attr("opacity", function (d) {
            if (hasSelection && d.name !== hovered && selected.indexOf(d.name) < 0) return 0.3;
            return 1;
        })
        .style("font-weight", function (d) {
            if (d.name === hovered || selected.indexOf(d.name) >= 0) return "bold";
            return "normal";
        });
}

/**
 * Update scatterplot dot colors based on selected indicator and year.
 */
function updateScatterStyle() {
    if (!scatterDots) return;

    let indicator = state.selectedIndicator;
    let year = state.selectedYear;
    let yearData = getDataForYear(year);

    // Build lookup: country name -> value
    let valueLookup = {};
    yearData.forEach(function (d) {
        valueLookup[d.Name] = d[indicator];
    });

    // Color scale same as map
    let values = yearData.map(function (d) { return d[indicator]; })
        .filter(function (v) { return v != null && !isNaN(v); });
    let extent = d3.extent(values);

    let colorScale = d3.scaleSequential(d3.interpolateBlues)
        .domain(extent[0] !== undefined ? extent : [0, 1]);

    // Store colors on data objects so updateScatterHighlight can use them
    scatterData.forEach(function (d) {
        let val = valueLookup[d.name];
        if (val != null && !isNaN(val)) {
            d._indicatorColor = colorScale(val);
            d._indicatorStroke = d3.color(colorScale(val)).darker(1).toString();
        } else {
            d._indicatorColor = "#ccc";
            d._indicatorStroke = "#999";
        }
    });

    // Apply colors (only to non-highlighted dots)
    scatterDots
        .transition().duration(300)
        .attr("fill", function (d) {
            if (d.name === state.hoveredCountry) return "red";
            if (state.selectedCountries.indexOf(d.name) >= 0) return "#ff6600";
            return d._indicatorColor;
        })
        .attr("stroke", function (d) {
            if (d.name === state.hoveredCountry) return "darkred";
            if (state.selectedCountries.indexOf(d.name) >= 0) return "#cc5500";
            return d._indicatorStroke;
        });
}
```

---

### static/js/linechart.js — Time-Series Line Chart

```javascript
/**
 * linechart.js — Time-series line chart for selected countries.
 *
 * Task 5: Show line chart on country click (1960–2020).
 * Task 6: Update on indicator/year/selection changes.
 *         Uses d3 enter/update/exit pattern — no full redraws.
 */

let lineWidth = 700;
let lineHeight = 350;
let lineMargin = { top: 40, right: 150, bottom: 50, left: 70 };
let lineSvg = null;
let lineXScale = null;
let lineYScale = null;
let lineXAxis = null;
let lineYAxis = null;
let lineGroup = null;
let lineColorScale = null;
let yearMarkerLine = null;

// Distinct colors for multiple country lines
let lineColors = d3.scaleOrdinal(d3.schemeCategory10);

function initLineChart() {
    let plotWidth = lineWidth - lineMargin.left - lineMargin.right;
    let plotHeight = lineHeight - lineMargin.top - lineMargin.bottom;

    lineSvg = d3.select("#svg_line_plot")
        .append("svg")
        .attr("width", lineWidth)
        .attr("height", lineHeight);

    lineGroup = lineSvg.append("g")
        .attr("transform", "translate(" + lineMargin.left + "," + lineMargin.top + ")");

    // Scales
    lineXScale = d3.scaleLinear()
        .domain([1960, 2020])
        .range([0, plotWidth]);

    lineYScale = d3.scaleLinear()
        .domain([0, 100])
        .range([plotHeight, 0]);

    // Axes
    lineXAxis = lineGroup.append("g")
        .attr("class", "axis x-axis")
        .attr("transform", "translate(0," + plotHeight + ")")
        .call(d3.axisBottom(lineXScale).tickFormat(d3.format("d")));

    lineYAxis = lineGroup.append("g")
        .attr("class", "axis y-axis")
        .call(d3.axisLeft(lineYScale));

    // Y axis label
    lineGroup.append("text")
        .attr("class", "y-axis-label")
        .attr("x", -plotHeight / 2)
        .attr("y", -55)
        .attr("text-anchor", "middle")
        .attr("transform", "rotate(-90)")
        .style("font-size", "11px");

    // Title
    lineGroup.append("text")
        .attr("class", "line-title")
        .attr("x", plotWidth / 2)
        .attr("y", -15)
        .attr("text-anchor", "middle")
        .style("font-size", "13px")
        .style("font-weight", "bold")
        .text("");

    // Year marker line
    yearMarkerLine = lineGroup.append("line")
        .attr("class", "year-marker")
        .attr("y1", 0)
        .attr("y2", plotHeight)
        .attr("stroke", "#999")
        .attr("stroke-width", 1.5)
        .attr("stroke-dasharray", "5,5")
        .style("opacity", 0);

    // Clip path
    lineGroup.append("defs").append("clipPath")
        .attr("id", "line-clip")
        .append("rect")
        .attr("width", plotWidth)
        .attr("height", plotHeight);

    // Register for coordination events
    onStateChange('selectionChange', updateLineChart);
    onStateChange('indicatorChange', updateLineChart);
    onStateChange('yearChange', updateYearMarker);
}

/**
 * Update line chart with selected countries and current indicator.
 * Uses enter/update/exit pattern.
 */
function updateLineChart() {
    if (!lineGroup) return;

    let plotWidth = lineWidth - lineMargin.left - lineMargin.right;
    let plotHeight = lineHeight - lineMargin.top - lineMargin.bottom;
    let indicator = state.selectedIndicator;
    let countries = state.selectedCountries;

    // Show/hide line chart container
    let container = d3.select("#svg_line_plot");
    if (countries.length === 0) {
        container.style("opacity", 0);
        return;
    }
    container.style("opacity", 1);

    // Get time series for all selected countries
    let allSeries = countries.map(function (name) {
        let series = getTimeSeries(name, indicator);
        return {
            name: name,
            values: series.filter(function (d) { return d.value != null && !isNaN(d.value); })
        };
    });

    // Update Y domain
    let allValues = [];
    allSeries.forEach(function (s) {
        s.values.forEach(function (d) { allValues.push(d.value); });
    });
    let yExtent = d3.extent(allValues);
    if (yExtent[0] === undefined) yExtent = [0, 100];
    let yPad = (yExtent[1] - yExtent[0]) * 0.1 || 1;
    lineYScale.domain([yExtent[0] - yPad, yExtent[1] + yPad]);

    // Update axes (transition)
    lineYAxis.transition().duration(300).call(d3.axisLeft(lineYScale));

    // Update title
    lineGroup.select(".line-title")
        .text(indicator + " for selected countries");

    // Update Y axis label
    lineGroup.select(".y-axis-label")
        .text(indicator.length > 40 ? indicator.substring(0, 40) + "..." : indicator);

    // Line generator
    let line = d3.line()
        .defined(function (d) { return d.value != null && !isNaN(d.value); })
        .x(function (d) { return lineXScale(d.year); })
        .y(function (d) { return lineYScale(d.value); });

    // DATA JOIN — lines
    let lines = lineGroup.selectAll(".country-line")
        .data(allSeries, function (d) { return d.name; });

    // EXIT
    lines.exit()
        .transition().duration(300)
        .attr("opacity", 0)
        .remove();

    // ENTER
    let linesEnter = lines.enter()
        .append("path")
        .attr("class", "country-line")
        .attr("fill", "none")
        .attr("stroke-width", 2.5)
        .attr("opacity", 0);

    // UPDATE + ENTER
    linesEnter.merge(lines)
        .transition().duration(300)
        .attr("d", function (d) { return line(d.values); })
        .attr("stroke", function (d) { return lineColors(d.name); })
        .attr("opacity", 1);

    // DATA JOIN — legend items
    let legend = lineGroup.selectAll(".legend-item")
        .data(allSeries, function (d) { return d.name; });

    legend.exit().remove();

    let legendEnter = legend.enter()
        .append("g")
        .attr("class", "legend-item");

    legendEnter.append("rect");
    legendEnter.append("text");

    let legendMerge = legendEnter.merge(legend)
        .attr("transform", function (d, i) {
            return "translate(" + (plotWidth + 10) + "," + (i * 20) + ")";
        });

    legendMerge.select("rect")
        .attr("width", 12)
        .attr("height", 12)
        .attr("fill", function (d) { return lineColors(d.name); });

    legendMerge.select("text")
        .attr("x", 16)
        .attr("y", 10)
        .style("font-size", "10px")
        .text(function (d) { return d.name; });

    // Update year marker
    updateYearMarker();
}

/**
 * Update the vertical year marker line.
 */
function updateYearMarker() {
    if (!yearMarkerLine) return;

    let countries = state.selectedCountries;
    if (countries.length === 0) {
        yearMarkerLine.style("opacity", 0);
        return;
    }

    let x = lineXScale(state.selectedYear);
    yearMarkerLine
        .attr("x1", x)
        .attr("x2", x)
        .style("opacity", 0.7);
}
```

---

### static/styles/style.css

```css
:root{
    --division_width: 400px;
}

body {
    padding-left: 3em;
    font-family: Calibri, Arial, Helvetica, sans-serif;
    color: #222222;
    background-color: #fff;
}

.label{
    font-size: small;
}

div.tooltip {
    position: absolute;
    text-align: left;
    width: auto;
    max-width: 450px;
    height: auto;
    padding: 10px;
    font-size: 13px;
    line-height: 1.5;
    background: floralwhite;
    border: 1px solid #ccc;
    border-radius: 8px;
    pointer-events: none;
    z-index: 100;
    box-shadow: 2px 2px 6px rgba(0,0,0,0.15);
}

.subtitle text {
  font-size: 10px;
  text-decoration: underline;
  fill: gray;
}

path.line {
  fill: none;
  stroke: midnightblue;
  stroke-width: 3px;
}

.axis path, .axis line {
  fill: none;
  stroke: #595065;
  shape-rendering: geometricPrecision;
}

text.title {
  font-size: 10px;
  fill: Black;
}

.main_container {
    display: flex;
    flex-direction: row;
    align-items: flex-start;
    height: auto; width: auto;
    margin-top:5px; margin-bottom: 10px; margin-left:5px; padding-top: 5px; padding-bottom: 10px; padding-left:5px;
    box-shadow: rgba(0, 0, 0, 0.05) 0 0 0 1px, rgb(209, 213, 219) 0 0 0 1px inset;
}

.container_l {
    flex-shrink: 0;
    height: auto; padding: 10px; width: 800px;
    border: 0 solid black;
    font-size: large;
}
.container_r {
    flex-shrink: 0;
    height: auto; padding: 10px; width: 470px;
    border: 0 solid black;
    font-size: large;
}

.container_tool {
    float: left; display: table-cell; vertical-align:top;
    height: auto; padding: 10px; width: auto; margin-left: 0px; margin-top: -100px;
    border: 0 solid black;
    font-size: large;
}

.title_div {
    margin-left:5px;
}

.dd_container {
    float: left; align-content: center;
    height: auto; width: auto;
    margin-top:5px; margin-bottom: 10px; margin-left:5px; padding: 5px;
    box-shadow: rgba(0, 0, 0, 0.05) 0 0 0 1px, rgb(209, 213, 219) 0 0 0 1px inset;
    opacity: 100.0;
}

.svg_line_plot {
    float:left; align-content: center;
    height: 400px; width: 71.2%;
    margin-top:0px; margin-bottom: 10px; margin-left:5px; padding-top: 0; padding-bottom: 0; padding-left:3%;
    box-shadow: rgba(0, 0, 0, 0.05) 0 0 0 1px, rgb(209, 213, 219) 0 0 0 1px inset;
    opacity: 0; font-size: large;
    transition: opacity 0.3s ease;
}

/* Country path hover effect */
.country {
    transition: opacity 0.15s ease;
    cursor: pointer;
}

/* Scatter dot styles */
.scatter-dot {
    transition: r 0.15s ease, opacity 0.15s ease;
}

/* Brush selection rectangle */
.brush .selection {
    fill: rgba(100, 100, 200, 0.2);
    stroke: #6464c8;
    stroke-width: 1;
}

/* Dropdown styling */
.dropdown {
    padding: 3px 8px;
    font-size: 13px;
    min-width: 300px;
}

/* Year slider */
#year_slider {
    vertical-align: middle;
}

/* Country line in line chart */
.country-line {
    fill: none;
    stroke-width: 2.5px;
}
```

---

## KEY CONCEPTS SUMMARY

**Libraries used:**
- Exercise 1: pandas, numpy, scikit-learn (SimpleImputer), matplotlib, seaborn
- Exercise 2: Flask, pandas, numpy, scikit-learn (StandardScaler, PCA), d3.js v5, topojson v3

**Data flow:** CSV → pandas (server) → filter to 49 countries → PCA on most recent year → json.dumps → Jinja2 template → JavaScript variables → d3 renders 3 coordinated views

**Architecture pattern:** Observer/Pub-Sub via coordination.js — central state object with registered listeners per event type

**d3 version:** v5 (uses `d3.event` for event access, `d3.mouse(this)` for coordinates, `.enter().merge()` for enter+update)

**Map projection:** `d3.geoEqualEarth()` — area-preserving, important for choropleth accuracy

**Color scale:** `d3.scaleSequential(d3.interpolateBlues)` — continuous blue gradient

**Imputation:** Median (robust to outliers in skewed economic data)

**PCA preprocessing:** StandardScaler (z-score normalization: mean=0, std=1) — required because PCA is scale-sensitive

---

When I paste a question, answer it based on the code above. Explain WHY decisions were made, not just WHAT the code does. If it's a multiple-choice question, tell me the correct answer and explain why the other options are wrong.
