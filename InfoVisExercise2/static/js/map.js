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
