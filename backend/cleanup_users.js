const mysql = require('mysql2/promise');

(async () => {
    try {
        const db = await mysql.createConnection({
            host: 'localhost',
            user: 'root',
            password: '',
            database: 'issue_tracking'
        });
        
        console.log("Identifying duplicate emails in Wings D, E, F, G...");
        const [duplicates] = await db.query(
            "SELECT uemail, COUNT(*) as count FROM users WHERE wing IN ('D', 'E', 'F', 'G') GROUP BY uemail HAVING count > 1"
        );
        
        console.table(duplicates);

        if (duplicates.length > 0) {
            console.log(`Found ${duplicates.length} duplicate email groups. Deleting...`);
            
            // Delete all but the lowest ID for each duplicate email
            const [deleteRes] = await db.query(`
                DELETE u1 FROM users u1
                JOIN users u2 ON u1.uemail = u2.uemail
                WHERE u1.user_id > u2.user_id 
                AND u1.wing IN ('D', 'E', 'F', 'G')
            `);
            
            console.log(`Cleanup complete. Deleted ${deleteRes.affectedRows} rows.`);
        } else {
            console.log("No duplicate emails found in wings D, E, F, G.");
        }

        await db.end();
    } catch (err) {
        console.error(err);
    }
    process.exit(0);
})();
