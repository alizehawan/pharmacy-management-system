const sql = require("mssql");

const config = {
    user: "alizeh", 
    password: "",  
    server: "DESKTOP-TDNDFEM", 
    database: "pharmacyproject1", 
    options: {
        encrypt: false, 
        trustServerCertificate: true, 
    }
};

const poolPromise = new sql.ConnectionPool(config)
    .connect()
    .then(pool => {
        console.log(" Connected to SQL Server");

        // 🔹 Run a test query
        pool.request().query("SELECT 1 AS test", (err, result) => {
            if (err) {
                console.error(" Test query failed:", err);
            } else {
                console.log(" Database query successful:", result.recordset);
            }
        });

        return pool;
    })
    .catch(err => {
        console.error(" Database connection failed:", err);
    });

module.exports = { sql, poolPromise, config };