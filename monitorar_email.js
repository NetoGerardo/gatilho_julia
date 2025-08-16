const express = require('express')
const morgan = require('morgan')
const cors = require('cors')
const path = require('path');
const fs = require('fs');
const moment = require('moment')

const momentTimezone = require('moment-timezone');

const app = express();
app.use(morgan('dev'));
app.use(cors());
app.use(express.json({ limit: '200mb' }));

const http = require('http').Server(app);

const axios = require('axios').default;

const { registrarMensagem } = require('./database.js');

const { google } = require('googleapis');

// Carregue as credenciais do arquivo JSON baixado
const credentials = require('./credentials_old.json');
const { client_secret, client_id, redirect_uris } = credentials.installed;
const oAuth2Client = new google.auth.OAuth2(client_id, client_secret, redirect_uris[0]);

// Escopo de permissão para ler e-mails
const SCOPES = ['https://www.googleapis.com/auth/gmail.readonly'];

const port = 3000;

// --- CONFIGURAÇÃO ---
const CREDENTIALS_PATH = path.join(__dirname, 'credentials_old.json');
const TOKEN_PATH = path.join(__dirname, 'token.json');
const EMAIL_SUBJECT_TO_SEARCH = 'Assunto Específico do E-mail'; // Altere para o assunto que você quer
// --------------------

async function checkEmails(assunto) {
    // Carrega as credenciais do cliente e o token do usuário
    const credentials = JSON.parse(fs.readFileSync(CREDENTIALS_PATH));
    const token = JSON.parse(fs.readFileSync(TOKEN_PATH));

    const { client_secret, client_id, redirect_uris } = credentials.installed;
    const oAuth2Client = new google.auth.OAuth2(client_id, client_secret, redirect_uris[0]);

    // Define as credenciais (incluindo o refresh_token) no cliente OAuth2
    oAuth2Client.setCredentials(token);

    const gmail = google.gmail({ version: 'v1', auth: oAuth2Client });

    try {
        console.log(`Buscando por e-mails não lidos com o assunto: "${assunto}"...`);
        const res = await gmail.users.messages.list({
            userId: 'me',
            q: `subject:"${assunto}" is:unread`,
        });

        const messages = res.data.messages;
        if (messages && messages.length > 0) {
            console.log(`Sucesso! Encontrado(s) ${messages.length} novo(s) e-mail(s).`);
            enviarNotificacaoWpp();
            // Adicione sua lógica aqui (ex: enviar uma notificação)
        } else {
            console.log('Nenhum e-mail novo encontrado.');
        }
    } catch (err) {
        console.error('A API do Gmail retornou um erro:', err.message);
    }
}

function enviarNotificacaoWpp() {
    let data = {
        number: "558897863204",
        text: `*Já temos estoque de "French Avenue - Vulcan Feu (100 ML)*\n\nhttps://www.thekingofparfums.com.br/produtos/french-avenue-vulcan-feu/?utm_source=email&utm_medium=stockalarm&utm_campaign=restock`,
        key: "auth-#64123411234"
    }

    var config = {
        method: "post",
        url: "http://212.90.120.53:3334/wpp/api/group/send/texto",
        data: data,
        headers: {
            "api_token": "auth-#65hs01k39akdka121",
        },
    };

    axios(config)
        .then((response) => {
            console.log("👍 Notificação enviada");
        }).catch(function (error) {

            console.log(error);
        });
}

function testeConexao() {
    let data = {
        number: "558897863204",
        text: `Conexão do monitorador de e-mails ✅`,
        key: "auth-#64123411234"
    }

    var config = {
        method: "post",
        url: "http://212.90.120.53:3334/wpp/api/group/send/texto",
        data: data,
        headers: {
            "api_token": "auth-#65hs01k39akdka121",
        },
    };

    axios(config)
        .then((response) => {
            console.log("👍 Notificação enviada");
        }).catch(function (error) {

            console.log(error);
        });
}

const titulo_email = "Já temos estoque de French Avenue - Vulcan Feu (100 ML)";

var cron = require('node-cron');

checkEmails(titulo_email);

cron.schedule('*/20 * * * * *', () => {
    checkEmails(titulo_email);
});

cron.schedule('0 5 * * *', () => {
    testeConexao();
});