
const http = require('http');

const endpoints = [
    'http://localhost:3000/users',
    'http://localhost:3000/news'
];

async function testEndpoint(url, options = {}) {
    return new Promise((resolve, reject) => {
        const req = http.request(url, options, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                console.log(`\n-- - Testing ${url} (${options.method || 'GET'})--- `);
                console.log(`Status: ${res.statusCode} `);
                try {
                    const json = JSON.parse(data);
                    console.log('Response:', JSON.stringify(json, null, 2).slice(0, 500) + (json.length > 500 ? '...' : ''));
                } catch (e) {
                    console.log('Response (raw):', data);
                }
                resolve();
            });
        });

        req.on('error', (err) => {
            console.error(`Error fetching ${url}: `, err.message);
            resolve();
        });

        if (options.body) {
            req.write(options.body);
        }
        req.end();
    });
}

(async () => {
    // Test numeric endpoints
    for (const url of endpoints) {
        await testEndpoint(url);
    }

    // Test Register
    const email = "test" + Date.now() + "@example.com";
    const password = "password123";

    const registerBody = JSON.stringify({
        name: "Test User",
        email: email,
        password: password
    });

    await testEndpoint('http://localhost:3000/auth/register', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Content-Length': Buffer.byteLength(registerBody)
        },
        body: registerBody
    });

    // Test Login
    const loginBody = JSON.stringify({
        email: email,
        password: password
    });

    await testEndpoint('http://localhost:3000/auth/login', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Content-Length': Buffer.byteLength(loginBody)
        },
        body: loginBody
    });
})();

