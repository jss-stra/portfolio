/**
 * Cars24 Humm Dashboard - Auto Setup Script
 * Requires a Google Cloud Project with Sheets + Apps Script API enabled.
 */

import fs from 'fs';
import {google} from 'googleapis';
import {authenticate} from '@google-cloud/local-auth';

const CREDENTIALS_PATH = 'credentials.json'; // downloaded OAuth credentials
const TOKEN_PATH = 'token.json';
const SCOPES = [
  'https://www.googleapis.com/auth/spreadsheets',
  'https://www.googleapis.com/auth/script.projects',
  'https://www.googleapis.com/auth/drive.file',
];

// Load or request authorization
async function authorize() {
  let client = await authenticate({keyfilePath: CREDENTIALS_PATH, scopes: SCOPES});
  fs.writeFileSync(TOKEN_PATH, JSON.stringify(await client.getAccessToken()));
  return client;
}

async function createDashboard(auth) {
  const sheets = google.sheets({version: 'v4', auth});

  const res = await sheets.spreadsheets.create({
    resource: {properties: {title: 'Humm Vendor Dashboard'}},
  });

  const spreadsheetId = res.data.spreadsheetId;
  console.log(`✅ Created spreadsheet: https://docs.google.com/spreadsheets/d/${spreadsheetId}`);

  // Add tabs
  const sheetTabs = [
    'Config_Tenure_Fees',
    'Products',
    'Sales',
    'Payouts',
    'Reconciliation_Log',
    'KPI_Dashboard'
  ];

  await sheets.spreadsheets.batchUpdate({
    spreadsheetId,
    resource: {requests: sheetTabs.map(name => ({addSheet: {properties: {title: name}}}))}
  });

  // Upload Apps Script project
  const script = google.script({version: 'v1', auth});
  const project = await script.projects.create({resource: {title: 'HummDashboard'}});
  const projectId = project.data.scriptId;

  const gsCode = fs.readFileSync('./HummDashboard.gs', 'utf8');
  const htmlCode = fs.readFileSync('./sales_sidebar.html', 'utf8');

  await script.projects.updateContent({
    scriptId: projectId,
    resource: {
      files: [
        {name: 'HummDashboard', type: 'SERVER_JS', source: gsCode},
        {name: 'sales_sidebar', type: 'HTML', source: htmlCode},
      ],
    },
  });

  console.log(`✅ Uploaded Apps Script project: https://script.google.com/home/projects/${projectId}/edit`);
}

authorize().then(createDashboard).catch(console.error);
