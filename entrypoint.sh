#!/bin/sh
set -e

# Parse inputs
environments="$1"
github_token="$2"
repository="$3"
output_format="$4"

parse_env_list() {
  if [ -z "$1" ]; then
    echo ""
  else
    echo "$1" | tr ',' '\n' | sed 's/^ *//;s/ *$//'
  fi
}

get_all_environments() {
  repo="$1"
  gh api repos/$repo/environments --paginate | jq -r '.environments[].name'
}

env_list="$(parse_env_list "$environments")"
repo_arg=""
[ -n "$repository" ] && repo_arg="$repository" || repo_arg="$GITHUB_REPOSITORY"

if [ -z "$env_list" ]; then
  env_list="$(get_all_environments "$repo_arg")"
fi

all_vars="{}"
output_file="env_vars.${output_format:-json}"

for env in $env_list; do
  if [ -n "$github_token" ]; then
    export GH_TOKEN="$github_token"
  fi
  vars_json=$(gh variable list -R "$repo_arg" --json name,value -e "$env")
  echo "$vars_json" | jq -r '.variables[] | "\(.name)=\(.value)"' >> "$GITHUB_ENV"
  all_vars=$(echo "$all_vars" | jq --argjson v "$vars_json" --arg e "$env" '. + {($e): ($v.variables | map({(.name): .value}) | add)}')
done

# Output to file
case "$output_format" in
  csv)
    echo "Environment,Name,Value" > "$output_file"
    for env in $env_list; do
      echo "$all_vars" | jq -r --arg env "$env" 'to_entries[] | select(.key==$env) | .value | to_entries[] | "'$env',[.key],[.value]"' >> "$output_file"
    done
    ;;
  env)
    for env in $env_list; do
      echo "$all_vars" | jq -r --arg env "$env" 'to_entries[] | select(.key==$env) | .value | to_entries[] | "[.key]=[.value]"' >> "$output_file"
    done
    ;;
  json|*)
    echo "$all_vars" | jq '.' > "$output_file"
    ;;
esac

echo "Output file: $output_file"
