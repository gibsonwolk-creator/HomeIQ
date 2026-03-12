const { Client } = require('@neondatabase/serverless');

exports.handler = async (event) => {
  // Handle CORS preflight
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' }, body: '' };
  }

  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method not allowed' };
  }

  let data;
  try {
    data = JSON.parse(event.body);
  } catch (e) {
    return { statusCode: 400, headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ error: 'Invalid JSON' }) };
  }

  const client = new Client({ connectionString: process.env.DATABASE_URL });

  try {
    await client.connect();

    // Create table if it doesn't exist
    await client.query(`
      CREATE TABLE IF NOT EXISTS survey_responses (
        id SERIAL PRIMARY KEY,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        firstname TEXT,
        lastname TEXT,
        email TEXT NOT NULL,
        zipcode TEXT,
        year_built INTEGER,
        sqft INTEGER,
        heating_type TEXT,
        home_type TEXT,
        monthly_bill INTEGER,
        upgrades_completed TEXT,
        notes TEXT
      )
    `);

    await client.query(
      `INSERT INTO survey_responses
        (firstname, lastname, email, zipcode, year_built, sqft, heating_type, home_type, monthly_bill, upgrades_completed, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
      [
        data.firstname || null,
        data.lastname || null,
        data.email,
        data.zipcode || null,
        data.year_built || null,
        data.sqft || null,
        data.heating_type || null,
        data.home_type || null,
        data.monthly_bill || null,
        data.upgrades_completed || null,
        data.notes || null,
      ]
    );

    await client.end();
    return {
      statusCode: 200,
      headers: { 'Access-Control-Allow-Origin': '*' },
      body: JSON.stringify({ success: true })
    };

  } catch (err) {
    console.error('DB error:', err);
    try { await client.end(); } catch {}
    return {
      statusCode: 500,
      headers: { 'Access-Control-Allow-Origin': '*' },
      body: JSON.stringify({ error: 'Database error', detail: err.message })
    };
  }
};
