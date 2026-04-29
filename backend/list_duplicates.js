const mysql = require('mysql2/promise');

(async () => {
    try {
        const db = await mysql.createConnection({
            host: 'localhost',
            user: 'root',
            password: '',
            database: 'issue_tracking'
        });
        
        console.log("Wings D, E, F, G Users:");
        const [rows] = await db.query(
            "SELECT user_id, uname, uemail, wing, house_no FROM users WHERE wing IN ('D', 'E', 'F', 'G') ORDER BY wing, house_no"
        );
        
        // Print in chunks to avoid truncation
        for (let i = 0; i < rows.length; i += 20) {
            console.table(rows.slice(i, i + 20));
        }

        await db.end();
    } catch (err) {
        console.error(err);
    }
    process.exit(0);
})();
