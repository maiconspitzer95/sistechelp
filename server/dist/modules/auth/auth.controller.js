"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.login = login;
exports.getMe = getMe;
exports.changePassword = changePassword;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const database_js_1 = require("../../config/database.js");
const env_js_1 = require("../../config/env.js");
const audit_js_1 = require("../../utils/audit.js");
const loginAttempts = new Map();
const MAX_ATTEMPTS = 10;
const BLOCK_DURATION_MS = 60 * 1000; // 1 minuto de bloqueio em caso de excesso de erros
function getClientIp(req) {
    return (req.headers['x-forwarded-for']?.toString() || req.socket.remoteAddress || '127.0.0.1').split(',')[0].trim();
}
function checkRateLimit(key) {
    const now = Date.now();
    const entry = loginAttempts.get(key);
    if (!entry)
        return { blocked: false, remainingSec: 0 };
    if (entry.blockedUntil > now) {
        const remainingSec = Math.ceil((entry.blockedUntil - now) / 1000);
        return { blocked: true, remainingSec };
    }
    // Se o tempo de bloqueio já expirou, limpa a entrada
    if (entry.blockedUntil > 0 && entry.blockedUntil <= now) {
        loginAttempts.delete(key);
    }
    return { blocked: false, remainingSec: 0 };
}
function recordFailedAttempt(key) {
    const now = Date.now();
    const entry = loginAttempts.get(key) || { attempts: 0, blockedUntil: 0 };
    entry.attempts += 1;
    if (entry.attempts >= MAX_ATTEMPTS) {
        entry.blockedUntil = now + BLOCK_DURATION_MS;
        loginAttempts.set(key, entry);
        return true; // Acabou de ser bloqueado
    }
    loginAttempts.set(key, entry);
    return false;
}
function resetAttempts(key) {
    loginAttempts.delete(key);
}
async function login(req, res) {
    try {
        const { loginOrRe, senha } = req.body;
        const ip = getClientIp(req);
        if (!loginOrRe || !senha) {
            return res.status(400).json({ error: 'Informe o Usuário/R.E. e a Senha' });
        }
        const trimmedInput = loginOrRe.trim();
        const rateLimitKey = `${ip}_${trimmedInput.toLowerCase()}`;
        const limitCheck = checkRateLimit(rateLimitKey);
        if (limitCheck.blocked) {
            await (0, audit_js_1.logAudit)(req, null, 'login_bloqueado_rate_limit', 'usuarios', null, null, {
                login: trimmedInput,
                motivo: `Excesso de tentativas. Bloqueado por ${limitCheck.remainingSec}s`,
            });
            return res.status(429).json({
                error: `Muitas tentativas incorretas. Acesso temporariamente suspenso por motivos de segurança. Tente novamente em ${limitCheck.remainingSec} segundos.`,
            });
        }
        const sql = `
      SELECT u.id, u.nome, u.re, u.login, u.email, u.senha_hash, u.ativo, u.pode_atender, u.cargo, u.trocar_senha,
             p.codigo as perfil_codigo, p.nome as perfil_nome, p.permissoes,
             s.id as setor_id, s.nome as setor_nome, s.sigla as setor_sigla
      FROM usuarios u
      JOIN perfis p ON p.id = u.perfil_id
      LEFT JOIN setores s ON s.id = u.setor_id
      WHERE LOWER(u.login) = LOWER($1) OR u.re = $1
    `;
        const result = await (0, database_js_1.query)(sql, [trimmedInput]);
        if (result.rows.length === 0) {
            recordFailedAttempt(rateLimitKey);
            await (0, audit_js_1.logAudit)(req, null, 'login_falha', 'usuarios', null, null, {
                login: trimmedInput,
                motivo: 'Usuário não encontrado',
            });
            return res.status(401).json({ error: 'Usuário ou senha incorretos' });
        }
        const user = result.rows[0];
        if (!user.ativo) {
            return res.status(403).json({ error: 'Usuário inativo. Procure a equipe de TI ou o gestor do seu setor.' });
        }
        const passwordMatch = await bcryptjs_1.default.compare(senha, user.senha_hash);
        if (!passwordMatch) {
            recordFailedAttempt(rateLimitKey);
            await (0, audit_js_1.logAudit)(req, user.id, 'login_falha', 'usuarios', user.id, null, {
                login: user.login,
                motivo: 'Senha incorreta',
            });
            return res.status(401).json({ error: 'Usuário ou senha incorretos' });
        }
        // Sucesso: limpar tentativas anteriores
        resetAttempts(rateLimitKey);
        const token = jsonwebtoken_1.default.sign({ id: user.id, perfil: user.perfil_codigo }, env_js_1.env.JWT_SECRET, { expiresIn: env_js_1.env.JWT_EXPIRES_IN });
        await (0, audit_js_1.logAudit)(req, user.id, 'login_sucesso', 'usuarios', user.id, null, { login: user.login });
        return res.json({
            token,
            user: {
                id: user.id,
                nome: user.nome,
                re: user.re,
                login: user.login,
                email: user.email,
                cargo: user.cargo,
                perfil_codigo: user.perfil_codigo,
                perfil_nome: user.perfil_nome,
                permissoes: user.permissoes,
                setor_id: user.setor_id,
                setor_nome: user.setor_nome,
                setor_sigla: user.setor_sigla,
                pode_atender: Boolean(user.pode_atender),
                trocar_senha: Boolean(user.trocar_senha),
            },
        });
    }
    catch (error) {
        console.error('Erro no login:', error);
        return res.status(500).json({ error: 'Erro interno ao realizar autenticação' });
    }
}
async function getMe(req, res) {
    return res.json({ user: req.user });
}
async function changePassword(req, res) {
    try {
        const { senhaAtual, novaSenha } = req.body;
        if (!senhaAtual || !novaSenha || novaSenha.length < 6) {
            return res.status(400).json({ error: 'A nova senha deve possuir pelo menos 6 caracteres' });
        }
        const userRes = await (0, database_js_1.query)('SELECT senha_hash, trocar_senha FROM usuarios WHERE id = $1', [req.user.id]);
        if (userRes.rows.length === 0) {
            return res.status(404).json({ error: 'Usuário não encontrado' });
        }
        const valid = await bcryptjs_1.default.compare(senhaAtual, userRes.rows[0].senha_hash);
        if (!valid) {
            return res.status(400).json({ error: 'Senha atual incorreta' });
        }
        const salt = await bcryptjs_1.default.genSalt(10);
        const novoHash = await bcryptjs_1.default.hash(novaSenha, salt);
        await (0, database_js_1.query)('UPDATE usuarios SET senha_hash = $1, trocar_senha = false, updated_at = NOW() WHERE id = $2', [
            novoHash,
            req.user.id,
        ]);
        await (0, audit_js_1.logAudit)(req, req.user.id, 'alteracao_senha', 'usuarios', req.user.id);
        return res.json({ message: 'Senha atualizada com sucesso' });
    }
    catch (error) {
        console.error('Erro ao alterar senha:', error);
        return res.status(500).json({ error: 'Erro ao alterar senha' });
    }
}
