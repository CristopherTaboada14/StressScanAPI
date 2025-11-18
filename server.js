const express = require("express");
const cors = require("cors");
const { sql, getPool } = require("./db");
require("dotenv").config();

const app = express();
app.use(express.json());
app.use(cors());

// ==========================================
// REGISTRO DE USUARIO
// ==========================================
app.post("/registro", async (req, res) => {
    const { nombre, correo, password } = req.body;

    try {
        const pool = await getPool();
        await pool.request()
            .input("nombre", sql.VarChar, nombre)
            .input("correo", sql.VarChar, correo)
            .input("password", sql.VarChar, password)
            .query(`
                INSERT INTO Usuarios (Nombre, Correo, PasswordHash)
                VALUES (@nombre, @correo, @password)
            `);

        res.json({ mensaje: "Usuario registrado" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ==========================================
// CREAR ENCUESTA
// ==========================================
app.post("/crear-encuesta", async (req, res) => {
    const { usuarioID } = req.body;

    try {
        const pool = await getPool();
        const result = await pool.request()
            .input("usuarioID", sql.Int, usuarioID)
            .query(`
                INSERT INTO Encuestas (UsuarioID)
                VALUES (@usuarioID);
                SELECT SCOPE_IDENTITY() AS EncuestaID;
            `);

        res.json({ encuestaID: result.recordset[0].EncuestaID });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ==========================================
// GUARDAR RESPUESTAS
// ==========================================
app.post("/guardar-respuestas", async (req, res) => {
    const { encuestaID, respuestas } = req.body;

    try {
        const pool = await getPool();

        for (let r of respuestas) {
            await pool.request()
                .input("encuestaID", sql.Int, encuestaID)
                .input("preguntaID", sql.Int, r.preguntaID)
                .input("valor", sql.Int, r.valor)
                .query(`
                    INSERT INTO Respuestas (EncuestaID, PreguntaID, ValorRespuesta)
                    VALUES (@encuestaID, @preguntaID, @valor)
                `);
        }

        res.json({ mensaje: "Respuestas guardadas" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ==========================================
// ANALIZAR ESTRES
// ==========================================
app.post("/analizar", async (req, res) => {
    const { encuestaID } = req.body;

    try {
        const pool = await getPool();
        const resp = await pool.request()
            .input("encuestaID", sql.Int, encuestaID)
            .query(`
                SELECT ValorRespuesta FROM Respuestas
                WHERE EncuestaID = @encuestaID
            `);

        const valores = resp.recordset.map(r => r.ValorRespuesta);
        const total = valores.reduce((a, b) => a + b, 0);

        let nivel = 1;
        if (total > 10) nivel = 2;
        if (total > 20) nivel = 3;
        if (total > 30) nivel = 4;

        await pool.request()
            .input("nivel", sql.Int, nivel)
            .input("encuestaID", sql.Int, encuestaID)
            .query(`
                UPDATE Encuestas
                SET NivelEstres = @nivel
                WHERE EncuestaID = @encuestaID
            `);

        res.json({ nivelEstres: nivel, puntaje: total });

    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ==========================================
// INICIAR SERVIDOR
// ==========================================
const PORT = 3000;
app.listen(PORT, () => {
    console.log(`🚀 Servidor arrancado en http://localhost:${PORT}`);
});
