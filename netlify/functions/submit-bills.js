const { Client } = require('@neondatabase/serverless');

exports.handler = async (event) => {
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

    await client.query(`
      CREATE TABLE IF NOT EXISTS bill_uploads (
        id SERIAL PRIMARY KEY,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        email TEXT NOT NULL,
        zipcode TEXT,
        provider TEXT,
        manual_bills TEXT
      )
    `);

    await client.query(
      `INSERT INTO bill_uploads (email, zipcode, provider, manual_bills)
       VALUES ($1, $2, $3, $4)`,
      [
        data.email,
        data.zipcode || null,
        data.provider || null,
        data.manual_bills ? JSON.stringify(data.manual_bills) : null,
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
