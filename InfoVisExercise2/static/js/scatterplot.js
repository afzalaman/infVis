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
            // fallback to indicator color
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