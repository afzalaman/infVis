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
