# GitHub Action: Export Environment Variables

This action fetches environment variables from GitHub environments using the gh CLI and outputs them in CSV, JSON, or .env format. It can also set them in GITHUB_ENV for use in workflows.

## Inputs
- `environments`: Comma-separated list of environment names (default: all)
- `github_token`: GitHub token (optional)
- `repository`: Repository name (optional)
- `output_format`: Output format: `csv`, `json`, or `env` (optional)

## Outputs
- File in the selected format (optional)
- Variables set in `GITHUB_ENV`

## Usage
```yaml
- uses: <your-username>/<your-action>@v1
  with:
    environments: "prod,dev"
    github_token: ${{ secrets.GITHUB_TOKEN }}
    repository: "owner/repo"
    output_format: "json"
```
