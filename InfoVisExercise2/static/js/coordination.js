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
