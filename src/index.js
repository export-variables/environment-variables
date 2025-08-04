const core = require('@actions/core');
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const createCsvWriter = require('csv-writer').createObjectCsvWriter;

function parseInputList(input) {
  return input ? input.split(',').map(e => e.trim()).filter(Boolean) : [];
}

async function main() {
  try {
    const environments = parseInputList(core.getInput('environments'));
    const githubToken = core.getInput('github_token');
    const repository = core.getInput('repository');
    const outputFormat = core.getInput('output_format') || 'json';

    // Build gh CLI command
    let repoArg = repository ? `--repo ${repository}` : '';
    let envList = environments.length ? environments : getAllEnvironments(repoArg);
    let allVars = {};

    for (const env of envList) {
      //   const cmd = `gh api repos/${repository || process.env.GITHUB_REPOSITORY}/environments/${env}/variables ${repoArg} ${githubToken ? `-H \"Authorization: token ${githubToken}\"` : ''}`;
      const cmd = `gh variable list -R ${repository || process.env.GITHUB_REPOSITORY} --json name,value -e "${env}" ${repoArg}`;
      const result = execSync(cmd, { encoding: 'utf-8' });
      const json = JSON.parse(result);
      // Use jQuery-like mapping to key=value pairs (simulating jq behavior)
      json.variables.forEach(variable => {
        fs.appendFileSync(process.env.GITHUB_ENV, `${variable.name}=${variable.value}\n`);
      });
      allVars[env] = json.variables.reduce((acc, v) => { acc[v.name] = v.value; return acc; }, {});
    }

    // Output to file
    const outFile = `env_vars.${outputFormat === 'env' ? 'env' : outputFormat}`;
    if (outputFormat === 'json') {
      fs.writeFileSync(outFile, JSON.stringify(allVars, null, 2));
    } else if (outputFormat === 'csv') {
      const records = [];
      for (const env in allVars) {
        for (const [key, value] of Object.entries(allVars[env])) {
          records.push({ environment: env, name: key, value });
        }
      }
      const csvWriter = createCsvWriter({
        path: outFile,
        header: [
          { id: 'environment', title: 'Environment' },
          { id: 'name', title: 'Name' },
          { id: 'value', title: 'Value' }
        ]
      });
      await csvWriter.writeRecords(records);
    } else if (outputFormat === 'env') {
      let envContent = '';
      for (const env in allVars) {
        for (const [key, value] of Object.entries(allVars[env])) {
          envContent += `${key}=${value}\n`;
        }
      }
      fs.writeFileSync(outFile, envContent);
    }
    core.setOutput('output_file', outFile);
  } catch (error) {
    core.setFailed(error.message);
  }
}

function getAllEnvironments(repoArg) {
  const repo = repoArg ? repoArg.split(' ')[1] : process.env.GITHUB_REPOSITORY;
// Use gh CLI to fetch all environments, handling pagination
  const cmd = `gh api repos/${repo}/environments --paginate`;
  const result = execSync(cmd, { encoding: 'utf-8' });
  const json = JSON.parse(result);
  return json.environments.map(e => e.name);
}

main();
