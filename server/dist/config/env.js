"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.env = void 0;
const dotenv_1 = __importDefault(require("dotenv"));
const path_1 = __importDefault(require("path"));
// Carrega .env da raiz do projeto com prioridade, e em seguida server/.env se existir
dotenv_1.default.config({ path: path_1.default.resolve(process.cwd(), '.env') });
dotenv_1.default.config({ path: path_1.default.resolve(__dirname, '../../../.env') });
dotenv_1.default.config({ path: path_1.default.resolve(__dirname, '../../.env') });
exports.env = {
    PORT: process.env.PORT ? parseInt(process.env.PORT, 10) : 5002,
    HOST: process.env.HOST || '0.0.0.0',
    NODE_ENV: process.env.NODE_ENV || 'production',
    CLIENT_URL: process.env.CLIENT_URL || '',
    DB: {
        host: process.env.DB_HOST || 'localhost',
        port: process.env.DB_PORT ? parseInt(process.env.DB_PORT, 10) : 5434,
        database: process.env.DB_NAME || 'sistech_desk',
        user: process.env.DB_USER || 'postgres',
        password: process.env.DB_PASSWORD || 'postgres',
        ssl: process.env.DB_SSL === 'true',
    },
    JWT_SECRET: process.env.JWT_SECRET || 'sistech_default_secret_key_2026',
    JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
    UPLOAD_DIR: process.env.UPLOAD_DIR || 'uploads',
    MAX_FILE_SIZE_MB: process.env.MAX_FILE_SIZE_MB ? parseInt(process.env.MAX_FILE_SIZE_MB, 10) : 15,
    // Integração com o Sistema de Agendamento de Salas (token exclusivo; nunca versionar o valor)
    AGENDAMENTO_INTEGRATION_TOKEN: process.env.AGENDAMENTO_INTEGRATION_TOKEN || '',
    // Antecedência padrão do suporte a reuniões, usada quando o Agendamento não informar a sua
    TI_SUPPORT_ADVANCE_MINUTES: Number.isFinite(parseInt(process.env.TI_SUPPORT_ADVANCE_MINUTES || '', 10))
        ? parseInt(process.env.TI_SUPPORT_ADVANCE_MINUTES, 10)
        : 15,
    // Fuso horário em que o Agendamento registra data e horário das reuniões
    INTEGRACAO_TIMEZONE: process.env.INTEGRACAO_TIMEZONE || 'America/Sao_Paulo',
};
