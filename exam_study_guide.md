# 📚 InfoVis Submission Exam — Complete Study Guide

> **Format**: ~30-minute TUWEL MCQ quiz, no code/material access allowed.  
> **Key rule**: They test whether YOU understand YOUR implementation — not just that it works.

---

## Table of Contents

1. [Exercise 1 — Data Cleaning & Visualization](#exercise-1--data-cleaning--visualization)
   - [1.1 Reading the CSV](#11-reading-the-csv-with-pandas)
   - [1.2 Removing Unusable Rows](#12-removing-unusable-rows)
   - [1.3 Missing Value Imputation](#13-missing-value-imputation)
   - [1.4 Visualization 1 — Matplotlib Line Chart](#14-visualization-1--matplotlib-line-chart)
   - [1.5 Visualization 2 — Seaborn Box Plot](#15-visualization-2--seaborn-box-plot)
   - [1.6 Saving & Verifying CSV](#16-saving--verifying-csv)
2. [Exercise 2 — Flask + d3 Coordinated Views](#exercise-2--flask--d3-coordinated-views)
   - [2.1 Flask Backend & Data Pipeline](#21-flask-backend--data-pipeline)
   - [2.2 Jinja2 Templating](#22-jinja2-templating)
   - [2.3 PCA Computation](#23-pca-computation)
   - [2.4 d3.js Scatterplot](#24-d3js-scatterplot-pcajs)
   - [2.5 d3.js Choropleth Map](#25-d3js-choropleth-map)
   - [2.6 d3.js Line Chart](#26-d3js-line-chart-time-series)
   - [2.7 Coordination System](#27-coordination-system)
   - [2.8 Brushing (d3.brush)](#28-brushing-d3brush)
   - [2.9 TopoJSON & Projections](#29-topojson--projections)
   - [2.10 d3 Enter/Update/Exit Pattern](#210-d3-enterupdateexit-pattern)
3. [Likely Question Patterns & Practice MCQs](#likely-question-patterns--practice-mcqs)

---

## Exercise 1 — Data Cleaning & Visualization

### 1.1 Reading the CSV with Pandas

**Your code:**
```python
df = pd.read_csv('agriRuralDevelopment.csv', na_values='NA')
```

**What you must know:**

| Concept | Detail |
|---------|--------|
| `na_values='NA'` | Tells Pandas to treat the literal string `"NA"` as `NaN` (missing). Without this, `"NA"` would be read as a regular string and numeric columns would become `object` dtype. |
| Default separator | `pd.read_csv` uses `,` (comma) by default. Our file is comma-separated. |
| Quoted column names | Some column names contain commas (e.g., `"Egypt, Arab Rep."`). Pandas handles this automatically because the CSV follows RFC 4180 — fields with commas are wrapped in double quotes. |
| `df.shape` | Returns `(rows, columns)` — a tuple. E.g., `(13908, 55)` means 13908 rows and 55 columns. |
| `df.dtypes` | Shows the data type of each column. Numeric columns should be `float64` or `int64`, not `object`. |

> [!IMPORTANT]
> **Likely question**: "What does `na_values='NA'` do?"  
> **Answer**: It ensures the string `"NA"` in the CSV is interpreted as a missing value (`NaN`), not as a text string. This is critical because without it, columns containing `"NA"` strings would be parsed as `object` (string) type instead of numeric.

---

### 1.2 Removing Unusable Rows

**Your code:**
```python
wb_aggregates = [
    'Arab World', 'Caribbean small states', 'Central Europe and the Baltics',
    'East Asia & Pacific', 'Europe & Central Asia', 'European Union',
    'Latin America & Caribbean', 'Middle East & North Africa',
    'North America', 'Small states', 'South Asia', 'Sub-Saharan Africa', 'World'
]
df = df[~df['Country Name'].isin(wb_aggregates)].copy()
```

**What you must know:**

| Concept | Detail |
|---------|--------|
| Why remove these rows? | The CSV contains rows for **aggregated regions** (e.g., "World", "European Union") mixed with individual country rows. We only need individual country data — aggregates would distort statistics and visualizations. |
| `~` operator | The tilde `~` is the **boolean NOT** operator in Pandas. `df['Country Name'].isin(wb_aggregates)` returns `True` for aggregate rows; `~` inverts it to keep only non-aggregates. |
| `.isin(list)` | Returns a boolean Series — `True` if the value is in the given list. |
| `.copy()` | Creates a deep copy of the filtered DataFrame to avoid `SettingWithCopyWarning`. Without `.copy()`, the new `df` might be a "view" of the original, and future assignments could raise warnings. |

> [!TIP]
> **Why not just check for country codes?** Because aggregate regions also have codes (e.g., `"EUU"` for EU). Filtering by a name-list is more explicit and readable.

---

### 1.3 Missing Value Imputation

**Your code:**
```python
from sklearn.impute import SimpleImputer
import numpy as np

numeric_cols = df.select_dtypes(include=[np.number]).columns.tolist()
imputer = SimpleImputer(strategy='median')
df[numeric_cols] = imputer.fit_transform(df[numeric_cols])
```

**What you must know:**

| Concept | Detail |
|---------|--------|
| `SimpleImputer` | From scikit-learn. Replaces `NaN` values with a computed statistic per column. |
| `strategy='median'` | Each missing value is replaced with the **median** of its column (computed from non-missing values). |
| Why median, not mean? | Median is **robust to outliers**. Economic data (GDP, population) is heavily right-skewed — a few extremely large values inflate the mean, making it unrepresentative. The median is unaffected by outliers. |
| `select_dtypes(include=[np.number])` | Selects only numeric columns for imputation. You wouldn't impute `Country Name` (a string). |
| `fit_transform()` | `fit` learns the median of each column; `transform` applies the replacement. `fit_transform` does both in one step. |
| Impute before filtering? | The hint says "You may need to impute before you completely filter your data-frame." This means: impute on a broader set of rows so you have more data to compute reliable medians, then filter afterward. In your implementation, you filter out aggregates FIRST, then impute — this is acceptable because you remove aggregates (not actual countries). |

> [!WARNING]
> **Common exam trap**: "What is the difference between `fit()`, `transform()`, and `fit_transform()`?"  
> - `fit(X)` — learns parameters (here: computes the median of each column from X)  
> - `transform(X)` — applies the learned parameters to fill NaN  
> - `fit_transform(X)` — combines both in a single call (equivalent to `fit(X)` then `transform(X)`)

**Other imputation strategies in scikit-learn:**

| Strategy | Description | When to use |
|----------|-------------|-------------|
| `mean` | Replace NaN with column mean | Normally distributed data |
| `median` | Replace NaN with column median | **Skewed data (our choice)** |
| `most_frequent` | Replace NaN with mode | Categorical data |
| `constant` | Replace NaN with a fixed value | When a default makes domain sense |
| `KNNImputer` | Use k-nearest neighbors | When values correlate across columns |
| `IterativeImputer` | Multivariate imputation (MICE) | Complex relationships between features |

---

### 1.4 Visualization 1 — Matplotlib Line Chart

**Your code:**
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

**What you must know:**

| Concept | Detail |
|---------|--------|
| Why a line chart? | The data is **temporal** (ordered time on x-axis). Line charts show trends and relative differences over time effectively — this is the canonical chart type for time-series. |
| `fig, ax = plt.subplots()` | Creates a figure and a single axes object. `ax` is the canvas you draw on. |
| `ax.plot(x, y)` vs `plt.plot(x, y)` | Using `ax.plot()` is the **object-oriented** matplotlib API — more explicit, allows multiple subplots. `plt.plot()` is the "stateful" shortcut. |
| `figsize=(12, 5)` | Width × Height in inches. |
| `ax.spines['top'].set_visible(False)` | Removes the top and right border lines — follows **Tufte's data-ink ratio** principle (remove non-data ink). |
| `plt.tight_layout()` | Automatically adjusts padding so labels don't overlap or get clipped. |
| Why filter `year <= 2019`? | Year 2020 might have incomplete data (COVID disruption, data lag). |
| Why these 6 countries? | They represent different income levels (high: USA/Germany, upper-middle: Brazil/China, lower: India/Nigeria) to show divergence patterns. |

> [!NOTE]
> **Design reasoning to remember**: "I chose a line chart because this data is temporal — a line makes trends visible. I removed top/right spines following Tufte's data-ink ratio principle."

---

### 1.5 Visualization 2 — Seaborn Box Plot

**Your code:**
```python
import seaborn as sns

col2 = 'Employment in agriculture (% of total employment) (modeled ILO estimate)'
df['decade'] = (df['year'] // 10 * 10).astype(int).astype(str) + 's'
df_agri = df[df['year'] >= 1991]

sns.boxplot(data=df_agri, x='decade', y=col2, ax=ax,
            color='steelblue', flierprops={'markersize': 2, 'alpha': 0.4})
```

**What you must know:**

| Concept | Detail |
|---------|--------|
| Why a box plot? | It shows **median, quartiles, spread, and outliers** simultaneously. A bar chart of means would hide variance — this connects to **Anscombe's Quartet** lesson (same summary stats, very different distributions). |
| `df['year'] // 10 * 10` | Integer division trick to bin years into decades: `1995 // 10 = 199`, `199 * 10 = 1990`. Then `.astype(str) + 's'` produces `"1990s"`. |
| Why filter `year >= 1991`? | The ILO employment data was not collected before 1991. Earlier rows contain only **imputed values** with no real observations — showing them would be misleading. |
| `flierprops` | Controls the appearance of outlier points. `markersize=2, alpha=0.4` makes them small and semi-transparent so they don't dominate. |
| Box plot anatomy | **Line in box** = median; **Box edges** = Q1 (25th percentile) and Q3 (75th percentile); **Whiskers** = extend to 1.5 × IQR; **Diamonds/dots** beyond whiskers = outliers. |
| What the plot shows | Median agricultural employment stays ~23-25% across decades; box height narrows over time (countries converging); outliers above 85% are least-developed countries with subsistence agriculture. |
| Why seaborn? | The assignment requires **two different visualization libraries**. Matplotlib for Viz 1, Seaborn for Viz 2. |

> [!IMPORTANT]
> **What is Anscombe's Quartet?** Four datasets with identical summary statistics (mean, variance, correlation) but very different distributions. Lesson: **always visualize your data** — summary statistics alone are not enough.

---

### 1.6 Saving & Verifying CSV

**Your code:**
```python
df.to_csv('agriRuralDevelopment_clean.csv', index=False)
df_check = pd.read_csv('agriRuralDevelopment_clean.csv')
print(df_check.shape)
print(df_check.isnull().sum().sum())
```

| Concept | Detail |
|---------|--------|
| `index=False` | Do NOT write the DataFrame row index as a column. Without this, you'd get an extra unnamed column (`0, 1, 2, ...`). |
| Why reload and check? | To verify the CSV was saved correctly — same shape, zero missing values (since we imputed everything). |
| `df.isnull().sum().sum()` | First `.sum()` = count of NaN per column; second `.sum()` = total across all columns. Should be `0` after imputation. |

---

---

## Exercise 2 — Flask + d3 Coordinated Views

### 2.1 Flask Backend & Data Pipeline

**Your code (app.py):**
```python
from flask import Flask, render_template
import json, pandas as pd, numpy as np
from sklearn.preprocessing import StandardScaler
from sklearn.decomposition import PCA

app = Flask(__name__)

@app.route('/')
def data():
    df = load_and_filter_data()
    indicators = [c for c in df.columns if c not in ['Name', 'Code', 'Year']]
    full_data = df.to_dict(orient='records')
    pca_data = compute_pca(df)
    return render_template("index.html",
        data=json.dumps(full_data),
        pca_data=json.dumps(pca_data),
        indicators=json.dumps(indicators))
```

**What you must know:**

| Concept | Detail |
|---------|--------|
| `Flask(__name__)` | Creates the Flask application. `__name__` tells Flask where to find templates/static files relative to this module. |
| `@app.route('/')` | A **decorator** that maps the URL path `/` to the `data()` function. When a browser visits `http://localhost:5000/`, Flask calls `data()`. |
| `render_template()` | Renders the Jinja2 HTML template and passes Python variables to it. |
| `json.dumps()` | Converts Python objects (list, dict) to JSON strings so they can be embedded in HTML/JavaScript. |
| `df.to_dict(orient='records')` | Converts the DataFrame to a list of dictionaries, one dict per row: `[{'Name': 'Austria', 'Year': 2020, ...}, ...]`. This is the format JavaScript expects. |
| `load_and_filter_data()` | Reads the clean CSV and filters to only the 49 countries in the `COUNTRIES` list using `df[df['Name'].isin(COUNTRIES)]`. |
| Why filter on the server? | Reduces data sent to the client. Only the countries needed for visualization are transferred. |
| `SEND_FILE_MAX_AGE_DEFAULT = 0` | Disables browser caching of static files during development so changes to JS/CSS are immediately visible. |
| `TEMPLATES_AUTO_RELOAD = True` | Flask reloads Jinja templates when they change — useful for development. |

> [!TIP]
> **"Why use Flask + d3 instead of pure Python?"** Flask handles data processing (Pandas, sklearn) on the server. d3.js handles **interactive visualization** in the browser. This architecture separates concerns: Python is better for data crunching, JavaScript/d3 is better for DOM manipulation and user interaction.

---

### 2.2 Jinja2 Templating

**Your code (index.html):**
```html
<script>
    let data = {{ data | safe }};
    let pcaData = {{ pca_data | safe }};
    let indicators = {{ indicators | safe }};
</script>
```

**What you must know:**

| Concept | Detail |
|---------|--------|
| `{{ variable }}` | Jinja2 expression syntax — inserts the value of a Python variable into the HTML. |
| `| safe` filter | By default, Jinja2 **escapes** HTML special characters (`<`, `>`, `&`, `"`) to prevent XSS attacks. The `safe` filter marks the string as safe, disabling escaping. **This is necessary** because `json.dumps()` produces valid JSON that would break if characters like `"` were escaped to `&quot;`. |
| How does data reach JavaScript? | Flask renders the template → Jinja2 replaces `{{ data | safe }}` with the JSON string → the browser receives `let data = [{"Name":"Afghanistan",...},...];` → JavaScript parses it as a regular JS object (JSON is valid JS). |
| `url_for('static', filename='...')` | Jinja2 function that generates the correct URL path to static files. E.g., `url_for('static', filename='js/map.js')` → `/static/js/map.js`. |

> [!WARNING]
> **Common question**: "What happens if you remove `| safe`?"  
> **Answer**: Jinja2 would escape the JSON string. Double quotes `"` become `&quot;`, `<` becomes `&lt;`, etc. The JavaScript parser would fail because it receives mangled text instead of valid JSON.

---

### 2.3 PCA Computation

**Your code (app.py):**
```python
def compute_pca(df):
    max_year = df['Year'].max()
    df_recent = df[df['Year'] == max_year].copy()

    indicator_cols = [c for c in df.columns if c not in ['Name', 'Code', 'Year']]
    X = df_recent[indicator_cols].values.astype(float)

    # Fill NaN with column means
    col_means = np.nanmean(X, axis=0)
    for i in range(X.shape[1]):
        mask = np.isnan(X[:, i])
        X[mask, i] = col_means[i]

    # Scale then PCA
    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)
    pca = PCA(n_components=2)
    coords = pca.fit_transform(X_scaled)
```

**What you must know:**

| Concept | Detail |
|---------|--------|
| **PCA (Principal Component Analysis)** | A dimensionality reduction technique. It finds new axes (principal components) that capture the maximum variance in the data. With `n_components=2`, it projects high-dimensional data (many indicators) down to 2D for visualization. |
| Why only the most recent year? | PCA needs one row per country. Using only 2020 data gives us one data point per country with all indicator values as features. |
| Why `StandardScaler`? | **Critical!** PCA is sensitive to feature scale. If "Population" is in millions and "% employment" is 0-100, population would dominate the variance. `StandardScaler` standardizes each feature to **mean=0, std=1**, making all features equally important. |
| What does `StandardScaler` do? | For each column: `z = (x - mean) / std`. This is called **z-score normalization** or **standardization**. |
| `np.nanmean(X, axis=0)` | Computes the mean of each column, ignoring NaN values. `axis=0` means "across rows" (column-wise). |
| `pca.explained_variance_ratio_` | Array showing what fraction of total variance each principal component captures. E.g., `[0.35, 0.20]` means PC1 captures 35% of variance, PC2 captures 20%. Together they explain 55% of total variance. |
| What the PCA scatterplot shows | Countries that are **similar** across all indicators appear **close together**. Countries that differ appear far apart. Clusters indicate groups of similar countries. |
| `n_components=2` | We want 2D coordinates for a 2D scatterplot. |

> [!IMPORTANT]
> **Why must you scale before PCA?**  
> PCA finds directions of maximum variance. If features have different scales (e.g., GDP in billions vs. percentage values 0–100), PCA would be dominated by the high-magnitude features. Standardization ensures all features contribute equally.

**PCA step-by-step conceptual flow:**
1. Standardize data (mean=0, std=1 per feature)
2. Compute the covariance matrix of standardized features
3. Compute eigenvalues and eigenvectors of the covariance matrix
4. Sort eigenvectors by eigenvalue (largest first) — these are the principal components
5. Project data onto the top-k eigenvectors (k=2 in our case)

---

### 2.4 d3.js Scatterplot (PCA)

**Your code (scatterplot.js):**

**What you must know:**

| Concept | Detail |
|---------|--------|
| `d3.scaleLinear()` | Creates a linear mapping from **domain** (data range) to **range** (pixel range). E.g., `.domain([-3, 5]).range([0, 360])` maps data value 1 → 120px. |
| Why 10% padding on extent? | `xPad = (xExtent[1] - xExtent[0]) * 0.1` — adds breathing room so dots at the extremes aren't clipped by the axes. |
| `d3.axisBottom()` / `d3.axisLeft()` | Create SVG axis elements. `axisBottom` puts tick labels below (for x-axis), `axisLeft` puts them left (for y-axis). |
| Dot = `<circle>` element | Each country is rendered as an SVG `<circle>` with `cx`, `cy` (position from PCA coordinates), and `r` (radius). |
| `.data(scatterData, function(d) { return d.name; })` | The second argument is a **key function** — it tells d3 how to match data to DOM elements. Using `d.name` means d3 tracks each dot by country name, enabling proper enter/update/exit. |
| Labels = `<text>` elements | Each dot has a corresponding text label offset by +7px horizontally. `pointer-events: none` prevents labels from intercepting mouse events. |
| Axis labels with variance | `"PC1 (35.0% variance)"` — shows how much information each axis captures. |

**Hover via brush overlay:**
```javascript
brushGroup.select(".overlay")
    .on("mousemove", function() {
        let [mx, my] = d3.mouse(this);
        // Find closest dot within 15px radius
        ...
        setHoveredCountry(closest ? closest.name : null);
    })
```

| Concept | Detail |
|---------|--------|
| `d3.mouse(this)` | Returns `[x, y]` coordinates of the mouse relative to the element (`this`). |
| Why find "closest" instead of direct hit? | Dots are small (5px radius). Finding the nearest dot within 15px tolerance gives a much better user experience — you don't need pixel-perfect aim. |
| Euclidean distance | `Math.sqrt((mx-cx)² + (my-cy)²)` — standard distance formula to find the nearest dot. |

---

### 2.5 d3.js Choropleth Map

**Your code (map.js):**

**What you must know:**

| Concept | Detail |
|---------|--------|
| **Choropleth map** | A map where regions are colored based on a data variable. Darker color = higher value. |
| `d3.json("world-topo.json")` | Loads the TopoJSON file asynchronously. `.then(function(data) {...})` runs when loading is complete (this is a **Promise**). |
| `topojson.feature(data, data.objects.countries)` | Converts **TopoJSON** → **GeoJSON**. TopoJSON is a compact format (shared arcs); GeoJSON has explicit polygon coordinates that d3 can draw. |
| `d3.geoEqualEarth()` | A **map projection** — converts lat/lon coordinates to 2D pixel coordinates. Equal Earth projection preserves area proportions (unlike Mercator). |
| `d3.geoPath().projection(proj)` | Creates a path generator that converts GeoJSON features into SVG `<path>` `d` attributes (the complex polygon shapes). |
| `d3.scaleSequential(d3.interpolateBlues)` | A sequential color scale: low values → light blue, high values → dark blue. `.domain([min, max])` sets the data range. |
| `d.properties.id` | Each country feature has a property `id` (e.g., `"AUT"` for Austria) — this is the **ISO 3166-1 alpha-3** country code used to match map shapes to data. |
| `d.properties.admin` | The full country name in the TopoJSON (e.g., `"Austria"`). |
| `valueLookup[d.Code]` | Hash map for O(1) lookup: given a country code, find its indicator value for coloring. |

**Map coloring logic:**
```javascript
mapPaths
    .transition().duration(300)
    .attr('fill', function(d) {
        let val = valueLookup[d.properties.id];
        if (val != null && !isNaN(val)) return mapColorScale(val);
        return '#ddd';   // grey for countries with no data
    });
```

> [!NOTE]
> Countries not in our dataset get `#ddd` (light grey) — they have no data to color.

---

### 2.6 d3.js Line Chart (Time Series)

**Your code (linechart.js):**

**What you must know:**

| Concept | Detail |
|---------|--------|
| Purpose | Shows how a selected indicator changes over time (1960–2020) for clicked/brushed countries. |
| `d3.line()` | A line generator that converts an array of data points into an SVG path `d` attribute. |
| `.defined(function(d) { return d.value != null; })` | Tells the line generator to **skip** null values instead of drawing to (0,0). This creates gaps in the line for missing data. |
| `d3.scaleOrdinal(d3.schemeCategory10)` | Assigns a distinct color (from a 10-color palette) to each country's line. |
| Year marker line | A vertical dashed line (`stroke-dasharray: "5,5"`) showing the currently selected year on the x-axis. |
| Clip path | `<clipPath>` prevents lines from drawing outside the plot area when data is near the edges. |
| Show/hide logic | If no countries are selected (`countries.length === 0`), the container opacity is set to 0 (hidden). |

**Enter/Update/Exit on lines:**
```javascript
let lines = lineGroup.selectAll(".country-line")
    .data(allSeries, function(d) { return d.name; });

lines.exit().transition().duration(300).attr("opacity", 0).remove();  // EXIT

let linesEnter = lines.enter()
    .append("path").attr("class", "country-line")...;                  // ENTER

linesEnter.merge(lines).transition().duration(300)
    .attr("d", function(d) { return line(d.values); })...;             // UPDATE
```

---

### 2.7 Coordination System

**Your code (coordination.js):**

This is the **central state manager**. It follows the **Observer (Pub/Sub) pattern**.

**Architecture:**
```
┌─────────────┐     notifies     ┌──────────────┐
│   State      │ ──────────────→ │  Map          │
│              │                 │  Scatterplot  │
│  indicator   │ ←──────────────  │  Line Chart   │
│  year        │     updates      └──────────────┘
│  hovered     │
│  selected[]  │
└─────────────┘
```

**What you must know:**

| Concept | Detail |
|---------|--------|
| `state` object | Single source of truth: `selectedIndicator`, `selectedYear`, `hoveredCountry`, `selectedCountries[]`, `brushActive`. |
| `onStateChange(event, callback)` | Registers a listener. When the event fires, the callback receives the current state. |
| `notifyListeners(event)` | Calls all registered callbacks for that event type. |
| Event types | `indicatorChange`, `yearChange`, `hoverChange`, `selectionChange`. |
| `setHoveredCountry(name)` | Updates `state.hoveredCountry` and calls `notifyListeners('hoverChange')`. All views that registered for `hoverChange` will update. |
| `toggleCountrySelection(name)` | Adds or removes a country from `selectedCountries[]` (toggle behavior). Sets `brushActive = false` (click overrides brush). |

**Who registers for what:**

| View | indicatorChange | yearChange | hoverChange | selectionChange |
|------|:-:|:-:|:-:|:-:|
| Map | ✅ (recolor) | ✅ (recolor) | ✅ (highlight) | ✅ (highlight) |
| Scatterplot | ✅ (restyle dots) | ✅ (restyle dots) | ✅ (highlight) | ✅ (highlight) |
| Line Chart | ✅ (redraw lines) | ✅ (year marker) | ❌ | ✅ (add/remove lines) |

**Helper functions:**

| Function | Purpose |
|----------|---------|
| `getTimeSeries(name, indicator)` | Filters `allData` for a country, extracts `{year, value}` pairs, sorts by year |
| `getDataForYear(year)` | Filters `allData` for a single year |
| `getCountryCode(name)` | Finds the 3-letter code for a country name |

> [!IMPORTANT]
> **Why a central state manager?** Without it, each view would need to know about every other view directly (tight coupling). With the coordination system, views are **loosely coupled** — they only know about the state object. Adding a new view only requires registering callbacks, not modifying existing views.

---

### 2.8 Brushing (d3.brush)

**Your code (scatterplot.js):**

```javascript
scatterBrush = d3.brush()
    .extent([[0, 0], [plotWidth, plotHeight]])
    .on("start", handleBrushStart)
    .on("brush", handleBrush)
    .on("end", handleBrushEnd);
```

**What you must know:**

| Concept | Detail |
|---------|--------|
| `d3.brush()` | Creates a 2D rectangular brush. The user drags to create a selection rectangle. |
| `.extent([[0,0], [w,h]])` | Defines the brushable area (the plot region). |
| Three events | `start` — user starts dragging; `brush` — user is dragging (fires continuously); `end` — user releases mouse. |
| `d3.event.selection` | Returns `[[x0,y0], [x1,y1]]` — the pixel coordinates of the brush rectangle. Returns `null` when the brush is cleared. |
| How are countries selected? | For each dot, check if its pixel position `(cx, cy)` falls within the brush rectangle: `cx >= x0 && cx <= x1 && cy >= y0 && cy <= y1`. |
| Clearing the brush | When `d3.event.selection` is `null` in the `end` handler and the brush was previously dragged, reset `selectedCountries` to `[]`. |
| `brushWasDragged` flag | Distinguishes a "click" (no drag) from a "drag then release". Without this flag, every click would clear the selection. |

---

### 2.9 TopoJSON & Projections

| Concept | Detail |
|---------|--------|
| **GeoJSON** | Standard format for geographic shapes. Each country is a full polygon (explicit coordinates). Large file size due to redundancy at shared borders. |
| **TopoJSON** | Compressed format. Shared borders are stored as **arcs** referenced by multiple polygons. Typically 80% smaller than GeoJSON. |
| `topojson.feature()` | Converts TopoJSON back to GeoJSON (needed by d3's path generator). |
| **Projection** | Mathematical function that maps 3D globe coordinates (lat/lon) to 2D screen coordinates (x/y pixels). |
| `d3.geoEqualEarth()` | A **pseudocylindrical equal-area** projection. Preserves area proportions — important for choropleth maps so visual area matches actual area. |
| Why not Mercator? | Mercator **distorts area** enormously — Greenland looks as big as Africa (in reality Africa is 14× larger). This would visually misrepresent data in a choropleth. |
| `.scale(180)` | Zoom level of the projection. |
| `.translate([w/2, h/2])` | Centers the map in the SVG canvas. |

---

### 2.10 d3 Enter/Update/Exit Pattern

This is fundamental to d3 and **heavily tested**.

```
Data:  [A, B, C, D]        (what we want)
DOM:   [A, B, E]            (what exists)

ENTER:  C, D                (new data → create new elements)
UPDATE: A, B                (existing data → update attributes)
EXIT:   E                   (removed data → remove elements)
```

**In your code (line chart):**
```javascript
// DATA JOIN
let lines = lineGroup.selectAll(".country-line")
    .data(allSeries, function(d) { return d.name; });   // key function

// EXIT — remove lines for deselected countries
lines.exit()
    .transition().duration(300)
    .attr("opacity", 0)
    .remove();

// ENTER — create lines for newly selected countries
let linesEnter = lines.enter()
    .append("path")
    .attr("class", "country-line");

// UPDATE — merge enter + existing, update path
linesEnter.merge(lines)
    .transition().duration(300)
    .attr("d", function(d) { return line(d.values); });
```

> [!IMPORTANT]
> **Why enter/update/exit instead of clearing and redrawing?**  
> 1. **Performance**: Only modifies what changed, doesn't recreate the entire DOM  
> 2. **Smooth transitions**: Existing elements can animate to new positions/colors  
> 3. **State preservation**: Existing elements keep event listeners, CSS classes, etc.

---

---

## Likely Question Patterns & Practice MCQs

### Category 1: "What does this code do?"

**Q1**: What does `na_values='NA'` do in `pd.read_csv()`?

- a) Removes all rows containing the string "NA"
- b) Replaces all NaN values with the string "NA"
- **c) Treats the string "NA" as a missing value (NaN)** ✅
- d) Ignores columns that contain "NA"

---

**Q2**: What does `SimpleImputer(strategy='median')` do?

- a) Removes all rows with missing values
- b) Replaces missing values with zero
- **c) Replaces each missing value with the median of its column** ✅
- d) Replaces missing values with the mean of the entire dataset

---

**Q3**: Why is `strategy='median'` preferred over `strategy='mean'` for this dataset?

- a) Median is faster to compute
- b) Mean requires normally distributed data
- **c) Median is robust to outliers, which is important for skewed economic data (e.g., GDP)** ✅
- d) Mean cannot be used with numeric columns

---

### Category 2: "Why did you make this decision?"

**Q4**: Why do you use `StandardScaler` before PCA?

- a) It converts string columns to numbers
- b) It removes outliers from the data
- **c) It standardizes features to mean=0, std=1 so features with larger scales don't dominate PCA** ✅
- d) It is required by scikit-learn's API

---

**Q5**: Why was a box plot chosen for Visualization 2 instead of a bar chart?

- a) Box plots are more colorful
- **b) Box plots show median, spread, and outliers — a bar chart of means would hide variance (Anscombe's Quartet lesson)** ✅
- c) Seaborn only supports box plots
- d) Bar charts cannot show temporal data

---

**Q6**: Why do you remove aggregated rows (like "World", "European Union")?

- a) They cause pandas errors
- **b) They are not individual countries and would distort statistics and visualizations** ✅
- c) They have no data
- d) The CSV format is invalid for those rows

---

### Category 3: "What would happen if...?"

**Q7**: What happens if you remove `| safe` from `{{ data | safe }}` in the Jinja2 template?

- a) Nothing — the page works the same
- b) The data is loaded asynchronously instead
- **c) Jinja2 escapes special characters (`"` → `&quot;`), breaking the JSON and causing a JavaScript error** ✅
- d) The data is encrypted for security

---

**Q8**: What happens if you skip `StandardScaler` before PCA?

- a) PCA will not run
- **b) Features with large absolute values (like GDP, population) will dominate the principal components, distorting the result** ✅
- c) The scatterplot coordinates will be negative
- d) The explained variance will always be 100%

---

**Q9**: What would happen if you used `df.to_dict(orient='list')` instead of `orient='records'`?

- a) Nothing — same result
- **b) The data structure would be `{col1: [...], col2: [...]}` (column-oriented) instead of `[{col1: val, col2: val, ...}, ...]` (row-oriented), breaking the JavaScript code that expects an array of objects** ✅
- c) It would throw a pandas error
- d) The JSON would be smaller

---

### Category 4: d3.js Specifics

**Q10**: In d3, what does the **key function** `function(d) { return d.name; }` do in `.data(array, keyFn)`?

- a) Sorts the data by name
- b) Filters out elements without a name
- **c) Tells d3 how to match data items to existing DOM elements — items with the same key are "updated", new keys "enter", removed keys "exit"** ✅
- d) Sets the CSS class of each element to the country name

---

**Q11**: What is the role of `d3.event.selection` in the brush handler?

- a) It returns the currently selected DOM element
- **b) It returns the pixel coordinates `[[x0,y0], [x1,y1]]` of the brush rectangle, or `null` if the brush is cleared** ✅
- c) It returns the data values within the brush
- d) It returns a boolean — whether any element is selected

---

**Q12**: Why does `updateMapColors()` use `.transition().duration(300)` instead of directly setting `fill`?

- a) It is required by d3's API
- b) It prevents race conditions
- **c) It creates a smooth animated color transition (300ms) when the indicator or year changes, improving the user experience** ✅
- d) It makes the code run faster

---

**Q13**: What does `topojson.feature(countries, countries.objects.countries)` do?

- a) Downloads country data from the internet
- b) Filters countries by name
- **c) Converts the compact TopoJSON format to GeoJSON FeatureCollection that d3's path generator can render** ✅
- d) Creates SVG path elements for each country

---

**Q14**: Why is `d3.geoEqualEarth()` used instead of `d3.geoMercator()`?

- a) Equal Earth is simpler to implement
- **b) Equal Earth preserves area proportions — critical for choropleth maps where visual area should reflect actual area. Mercator distorts area (makes Greenland look as large as Africa).** ✅
- c) Mercator is deprecated in d3 v5
- d) Equal Earth works with TopoJSON, Mercator does not

---

### Category 5: Architecture & Flask

**Q15**: In the architecture, where does the PCA computation happen?

- a) In the browser (JavaScript)
- **b) On the server (Python/Flask), then the 2D coordinates are sent to the client as JSON** ✅
- c) In the CSS stylesheet
- d) In the TopoJSON file

---

**Q16**: What is the purpose of the coordination.js module?

- a) It handles CSS animations
- **b) It maintains a shared state object and uses a callback-based notification system (Observer pattern) so all views update consistently without tight coupling** ✅
- c) It communicates with the Flask server via AJAX
- d) It validates user input

---

**Q17**: When a user hovers over a country on the map, what is the sequence of events?

- **a) `handleMapHover()` → `setHoveredCountry(name)` → `notifyListeners('hoverChange')` → `updateScatterHighlight()` is called (registered callback)** ✅
- b) The map directly calls `updateScatterHighlight()`
- c) The browser sends a request to Flask
- d) d3 automatically synchronizes all SVG elements

---

**Q18**: What does `d3.scaleSequential(d3.interpolateBlues).domain([min, max])` do?

- a) Creates a categorical color scale with blue shades
- **b) Creates a continuous color scale that maps values from `min` (light blue) to `max` (dark blue)** ✅
- c) Creates a logarithmic scale with blue color
- d) Creates a binary scale — below midpoint is white, above is blue

---

### Category 6: Data Flow

**Q19**: What is the data flow from CSV to the browser?

- **a) CSV → Pandas DataFrame → filter to COUNTRIES → `to_dict(orient='records')` → `json.dumps()` → Jinja2 template → JavaScript variable** ✅
- b) CSV → JavaScript → d3 → Flask → HTML
- c) CSV → JSON file → AJAX request → d3
- d) CSV → Flask → SQLite → API endpoint → JavaScript

---

**Q20**: How does the scatterplot know which countries are in the brush rectangle?

- a) d3 automatically provides a list of selected data
- b) The brush sends selected items to Flask
- **c) In the brush handler, each dot's pixel coordinates (`cx`, `cy`) are compared to the brush rectangle bounds (`x0,y0,x1,y1`). Dots inside the rectangle are selected.** ✅
- d) The brush uses the country names directly

---

## Quick-Reference Cheat Sheet

### Python/Pandas

| Function | What it does |
|----------|--------------|
| `pd.read_csv(file, na_values='NA')` | Read CSV, treat "NA" string as NaN |
| `df[~df['col'].isin(list)]` | Remove rows where col is in list |
| `df.select_dtypes(include=[np.number])` | Select only numeric columns |
| `SimpleImputer(strategy='median')` | Replace NaN with column median |
| `StandardScaler().fit_transform(X)` | Z-score normalize: (x-μ)/σ |
| `PCA(n_components=2).fit_transform(X)` | Reduce to 2D preserving max variance |
| `df.to_dict(orient='records')` | List of row-dicts for JSON |
| `df.to_csv(file, index=False)` | Save without row index |

### d3.js

| Function | What it does |
|----------|--------------|
| `d3.scaleLinear().domain().range()` | Linear value → pixel mapping |
| `d3.scaleSequential(d3.interpolateBlues)` | Continuous color scale |
| `d3.scaleOrdinal(d3.schemeCategory10)` | 10 distinct categorical colors |
| `d3.axisBottom()` / `d3.axisLeft()` | Create x/y axes |
| `d3.geoEqualEarth()` | Area-preserving map projection |
| `d3.geoPath().projection(p)` | GeoJSON → SVG path generator |
| `d3.brush()` | 2D rectangular selection |
| `d3.line().x(fn).y(fn)` | Data → SVG line path |
| `d3.mouse(element)` | Mouse coords relative to element |
| `selection.data(arr, keyFn)` | Data join with key function |
| `.enter().append()` | Create elements for new data |
| `.exit().remove()` | Remove elements for removed data |
| `.merge(existing)` | Combine enter + update selections |
| `.transition().duration(ms)` | Animate attribute changes |

### Flask/Jinja2

| Concept | Syntax |
|---------|--------|
| Route decorator | `@app.route('/')` |
| Render template | `render_template("file.html", var=value)` |
| Jinja2 variable | `{{ var }}` |
| Safe filter | `{{ var \| safe }}` |
| Static file URL | `{{ url_for('static', filename='path') }}` |
