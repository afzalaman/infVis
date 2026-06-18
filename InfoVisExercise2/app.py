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
