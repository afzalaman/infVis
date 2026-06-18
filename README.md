# infVis

## Exercise 1

The goal of this exercise is to get into some first contact with Python, Pandas data frames, and the many opportunities how to quickly generate static charts from data frames.

For the first exercise, load the provided CSV file, do some data cleaning, and check if your cleaning operation was successful using visualization. For inspiration, browse through some Kaggle notebooks. The original data was downloaded from Kaggle. 

The main purpose of the notebook is to preprocess the CSV file for further visualization. The following steps have to be performed: 

* Read the CSV using Pandas. The data has been slightly preprocessed in Excel to clean and simplify it. See the pandas.read_csv documentation to check how to parse the CSV correctly! (0.5 points)
* Remove unusable rows. The provided CSV may contain rows containing aggregated values or headers we do not need for our final visualization (we are only interested in the individual indicators, not their grouping into pre-defined categories). These rows need to be removed. (0.75 points)
* Take care of missing values. Sci-kit learn provides different data imputation methods. (0.75 points)
  (Hint: You may need to impute before you completely filter your data-frame. You need to make an educated judgment). 
* Visualize the data (twice). Every submitted notebook should contain at least two visualizations using at least two different Python visualization libraries. A list of the most wide-spread Python visualization libraries can be found in this article. You must concisely describe and explain each visualization and your decisions in a Markdown field. You will not receive the points for this task if you did not add a description/explanation. (max. 1.25 points per visualization) Only the first two visualizations will be graded. Submitting more than two visualizations will not result in additional points.
* Save the resulting table as CSV. To be sure that the data is correctly saved, you can load it again. You will have to work with this clean dataset for the second exercise. (0.5 points)

Possible visualizations include, but are not limited to: 

* Scatterplots and scatterplot matrices
* Parallel coordinates
* Radar charts
* Bar charts
* Box plots and histograms 
* Choropleth maps
* ...

## Exercise 2

The goal of the second exercise is to create multiple coordinated views on web pages, where users can interactively explore the data. The data processing is done in the back-end with Python (using a Flask server). This is a very lightweight method to combine the power of data processing of Python with the versatile interactive visualization abilities of d3. 

We provide a scaffold, where the client can request some dummy data from the server and the world map is rendered. For installation instructions, please consult the README.md from the framework. For useful links and some hints, please check the resources at the end of this section (below the image). You can and should generate multiple JavaScript source files.

The exercise is split into several sub-tasks: 

* **Task 1 (2 points)**: Load the CSV file generated in Exercise 1 on the server, Filter the data to the countries in the list COUNTRIES, and return the data to the client. We use the Flask template engine Jinja 2 for communication. For data loading, we recommend using Pandas and JSON.
  * COUNTRIES: `['Afghanistan', 'Albania', 'Algeria', 'Angola', 'Argentina', 'Armenia', 'Australia', 'Austria', 'Azerbaijan', 'Brazil', 'Bulgaria', 'Cameroon', 'Chile', 'China', 'Colombia', 'Croatia', 'Cuba', 'Cyprus', 'Czech Republic', 'Ecuador', 'Egypt, Arab Rep.', 'Eritrea', 'Ethiopia', 'France', 'Germany', 'Ghana', 'Greece', 'India', 'Indonesia', 'Iran, Islamic Rep.', 'Iraq', 'Ireland', 'Italy', 'Japan', 'Jordan', 'Kazakhstan', 'Kenya', 'Lebanon', 'Malta', 'Mexico', 'Morocco', 'Pakistan', 'Peru', 'Philippines', 'Russian Federation', 'Syrian Arab Republic', 'Tunisia', 'Turkey', 'Ukraine']`
* **Task 2 (2 points)**: On the server, compute a PCA based on the data of the most recent year only. You can use sci-kit learn to do that. Note that you need to take care of scaling the features appropriately! Send the resulting 2D coordinates (and potential intermediate steps required for visualization) to the client.
* **Task 3 (2 points)**: Use PCA result as a 2D scatterplot, where individual dots represent the countries. The association of the individual dots with the countries has to be clear.
* **Task 4 (4 points)**: Render a world map showing identifying maps of countries by coloring them with the appropriate color scheme. Allow the selection of the map rendered
* **Task 5 (5 points)**: Link the two charts: 
  * By hovering over a dot in the PCA scatterplot, highlight the corresponding country on the map. (up to 1.5 points)
  * By hovering over a country on the map, highlight the corresponding dot in the scatterplot. (up to 1.5 points) 
  * By clicking on a country on the map, render a line plot to show the change in the variable value of that country from 1960 – 2020. (up to 2 points)
* **Task 6 (3 points)**: Extend your system to support fully coordinated views using a shared interaction state across the PCA scatterplot, choropleth map, and time series.
  * Add rectangular brushing to the PCA scatterplot using d3.brush. Countries inside the brush selection must be highlighted in the scatterplot and on the map. The time series view must update to display all brushed countries. Clearing the brush must reset the selection. (up to 1 point)
  * Add a year slider for temporal interaction. Changing the selected year must update the choropleth map and the time series accordingly. (up to 1 point)
  * Ensure attribute-based coordination. Changing the selected indicator must consistently update the choropleth coloring, the time series values, and the styling of the scatterplot. All updates must use d3’s enter/update pattern and charts must not be fully redrawn. (up to 1 point)
* **Bonus Task (2 extra points)**: On hovering over a country on the Map, show details-on-demand (e.g., a tooltip showing 8 variable values of the country for the most recent year).
