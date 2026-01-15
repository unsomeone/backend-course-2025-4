import http from "http";
import fs from "fs";
import { Command } from "commander";
import { XMLBuilder } from "fast-xml-parser";

const program = new Command();

program
    .requiredOption("-i, --input <path>", "input file path")
    .requiredOption("-h, --host <host>", "server host")
    .requiredOption("-p, --port <port>", "server port");

program.parse(process.argv);

const options = program.opts();

// перевірка файлу
if (!fs.existsSync(options.input)) {
    console.error("Cannot find input file");
    process.exit(1);
}

const server = http.createServer((req, res) => {
    fs.readFile(options.input, "utf-8", (err, data) => {
        if (err) {
            res.statusCode = 500;
            res.end("Server error");
            return;
        }

        const jsonData = JSON.parse(data);
        const url = new URL(req.url, `http://${options.host}:${options.port}`);

        let result = jsonData;

        // фільтр ?normal=true
        if (url.searchParams.get("normal") === "true") {
            result = result.filter(item => item.COD_STATE === "1");
        }

        const banks = result.map(item => {
            const bank = {
                name: item.NAME,
                state_code: item.COD_STATE
            };

            if (url.searchParams.get("mfo") === "true") {
                bank.mfo_code = item.MFO;
            }

            return bank;
        });

        const builder = new XMLBuilder();
        const xml = builder.build({ banks: { bank: banks } });

        res.writeHead(200, { "Content-Type": "application/xml" });
        res.end(xml);
    });
});

server.listen(options.port, options.host, () => {
    console.log(`Server running at http://${options.host}:${options.port}`);
});
