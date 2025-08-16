// Importa as bibliotecas necessárias
const mysql = require('mysql2/promise'); // Usamos a versão com suporte a Promises
const moment = require('moment-timezone');

// 1. CONFIGURAÇÃO DA CONEXÃO COM O BANCO DE DADOS
// Crie um "pool" de conexões. É mais eficiente que criar uma nova conexão a cada consulta.
// Substitua com as suas credenciais reais do MySQL.
const dbPool = mysql.createPool({
  host: 'localhost',          // ou o IP do seu servidor de banco de dados
  user: "adminbd",
  password: "OceancWgKm8HE",
  database: 'api_gatilho', // o nome do seu banco de dados
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

/**
 * [NOVA FUNÇÃO] Verifica se uma mensagem já existe no banco com base no sender e timestamp.
 * @param {string} sender - O número do remetente (já formatado).
 * @param {number} timestamp - O timestamp da mensagem.
 * @returns {Promise<boolean>} - Retorna true se a mensagem já existe, false caso contrário.
 */
async function getTentativasMensagem(sender, timestamp, owner) {
  const sql = 'SELECT COUNT(*) as count FROM mensagens WHERE sender = ? AND timestamp = ? AND owner = ?';
  const values = [sender, timestamp, owner];

  try {
    const [rows] = await dbPool.execute(sql, values);
    // rows[0].count será 1 (ou mais) se o registro existir, e 0 se não existir.
    return rows[0].count;
  } catch (error) {
    console.error('❌ Erro ao verificar a existência da mensagem:', error);
    // Em caso de erro na consulta, é mais seguro assumir que talvez exista para evitar duplicatas.
    // Ou você pode lançar o erro e tratar em outro lugar.
    throw error;
  }
}

/**
 * Registra uma mensagem na tabela 'mensagens' do banco de dados.
 * @param {object} chat - O objeto do chat contendo os dados da mensagem.
 */
async function registrarMensagem(chat) {
  // 2. PREPARAÇÃO DOS DADOS PARA INSERÇÃO
  // Extrai e formata cada campo que será salvo no banco.

  //Owner
  const owner = chat.owner;

  // Remove o '@s.whatsapp.net' do final do número
  const sender = chat.wa_lastMessageSender.split('@')[0];

  // O conteúdo e o tipo da mensagem
  const content = chat.wa_lastMessageTextVote;
  const type = chat.wa_lastMessageType;

  // O timestamp original da mensagem (em milissegundos)
  const messageTimestamp = chat.wa_lastMsgTimestamp;

  // Converte o timestamp da mensagem para o formato DATETIME do MySQL (YYYY-MM-DD HH:MM:SS)
  const sent_at = moment(messageTimestamp).format('YYYY-MM-DD HH:mm:ss');

  // Pega a hora atual no fuso de São Paulo e formata para o MySQL
  const created_at = moment.tz('America/Sao_Paulo').format('YYYY-MM-DD HH:mm:ss');

  // 3. COMANDO SQL E EXECUÇÃO
  // A consulta SQL usa '?' como placeholders para evitar injeção de SQL. ESSA É A FORMA MAIS SEGURA!
  const sql = `
        INSERT INTO mensagens (owner, sender, content, type, timestamp, sent_at, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    `;

  const values = [owner, sender, content, type, messageTimestamp, sent_at, created_at];

  try {
    // Executa a consulta no banco de dados
    const [result] = await dbPool.execute(sql, values);
    console.log(`✅ Mensagem registrada com sucesso! ID da nova linha: ${result.insertId}`);
    return result;
  } catch (error) {
    console.error('❌ Erro ao registrar a mensagem no banco de dados:', error);
    throw error; // Lança o erro para que o código que chamou a função possa tratá-lo se necessário
  }
}

// 4. EXEMPLO DE COMO USAR A FUNÇÃO (veja o próximo passo)
module.exports = { registrarMensagem }; // Exporta a função para ser usada em outros arquivos