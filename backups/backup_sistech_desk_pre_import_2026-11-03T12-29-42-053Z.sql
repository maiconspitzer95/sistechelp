--
-- PostgreSQL database dump
--

\restrict cedda9Wh0IehJmAyVsAXJwTULlQ2RiKycwTGlGsPj3BK7fCBIW09TLsUuYWReGF

-- Dumped from database version 17.11
-- Dumped by pg_dump version 17.11

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: pgcrypto; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA public;


--
-- Name: EXTENSION pgcrypto; Type: COMMENT; Schema: -; Owner: 
--

COMMENT ON EXTENSION pgcrypto IS 'cryptographic functions';


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: anexos; Type: TABLE; Schema: public; Owner: mp_app
--

CREATE TABLE public.anexos (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    chamado_id uuid,
    mensagem_id uuid,
    nome_original character varying(255) NOT NULL,
    nome_arquivo character varying(255) NOT NULL,
    caminho character varying(500) NOT NULL,
    mime_type character varying(150),
    tamanho_bytes bigint,
    enviado_por_id uuid,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.anexos OWNER TO mp_app;

--
-- Name: atribuicoes_chamados; Type: TABLE; Schema: public; Owner: mp_app
--

CREATE TABLE public.atribuicoes_chamados (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    chamado_id uuid NOT NULL,
    tecnico_anterior_id uuid,
    tecnico_novo_id uuid,
    atribuido_por_id uuid NOT NULL,
    motivo text,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.atribuicoes_chamados OWNER TO mp_app;

--
-- Name: auditoria; Type: TABLE; Schema: public; Owner: mp_app
--

CREATE TABLE public.auditoria (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    usuario_id uuid,
    acao character varying(100) NOT NULL,
    entidade character varying(100) NOT NULL,
    entidade_id uuid,
    dados_anteriores jsonb,
    dados_novos jsonb,
    ip character varying(50),
    user_agent text,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.auditoria OWNER TO mp_app;

--
-- Name: avaliacoes; Type: TABLE; Schema: public; Owner: mp_app
--

CREATE TABLE public.avaliacoes (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    chamado_id uuid NOT NULL,
    usuario_id uuid NOT NULL,
    nota integer NOT NULL,
    comentario text,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT avaliacoes_nota_check CHECK (((nota >= 1) AND (nota <= 5)))
);


ALTER TABLE public.avaliacoes OWNER TO mp_app;

--
-- Name: base_conhecimento; Type: TABLE; Schema: public; Owner: mp_app
--

CREATE TABLE public.base_conhecimento (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    categoria_id uuid,
    titulo character varying(255) NOT NULL,
    conteudo text NOT NULL,
    resumo text,
    tags text[] DEFAULT '{}'::text[],
    palavras_chave text[] DEFAULT '{}'::text[],
    visualizacoes integer DEFAULT 0,
    util_sim integer DEFAULT 0,
    util_nao integer DEFAULT 0,
    ativo boolean DEFAULT true,
    criado_por_id uuid,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.base_conhecimento OWNER TO mp_app;

--
-- Name: campos_formulario; Type: TABLE; Schema: public; Owner: mp_app
--

CREATE TABLE public.campos_formulario (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    formulario_id uuid NOT NULL,
    nome_campo character varying(100) NOT NULL,
    rotulo character varying(150) NOT NULL,
    tipo_campo character varying(50) NOT NULL,
    obrigatorio boolean DEFAULT false,
    placeholder text,
    opcoes jsonb DEFAULT '[]'::jsonb,
    ordem integer DEFAULT 0,
    largura character varying(20) DEFAULT 'full'::character varying,
    validacao jsonb DEFAULT '{}'::jsonb,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.campos_formulario OWNER TO mp_app;

--
-- Name: categorias; Type: TABLE; Schema: public; Owner: mp_app
--

CREATE TABLE public.categorias (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    nome character varying(100) NOT NULL,
    slug character varying(100) NOT NULL,
    descricao text,
    icone character varying(50) DEFAULT 'HelpCircle'::character varying,
    setor_responsavel_id uuid,
    sla_horas integer DEFAULT 24,
    ativo boolean DEFAULT true,
    ordem integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.categorias OWNER TO mp_app;

--
-- Name: chamados; Type: TABLE; Schema: public; Owner: mp_app
--

CREATE TABLE public.chamados (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    protocolo character varying(50) NOT NULL,
    categoria_id uuid NOT NULL,
    setor_solicitante_id uuid,
    setor_atendimento_id uuid,
    solicitante_id uuid NOT NULL,
    tecnico_id uuid,
    prioridade character varying(20) DEFAULT 'media'::character varying NOT NULL,
    status character varying(30) DEFAULT 'aberto'::character varying NOT NULL,
    titulo character varying(255) NOT NULL,
    descricao text NOT NULL,
    vnc_ou_ip character varying(100),
    solucao text,
    data_primeira_resposta timestamp with time zone,
    data_resolucao timestamp with time zone,
    data_conclusao timestamp with time zone,
    prazo_limite timestamp with time zone,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.chamados OWNER TO mp_app;

--
-- Name: configuracoes; Type: TABLE; Schema: public; Owner: mp_app
--

CREATE TABLE public.configuracoes (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    chave character varying(100) NOT NULL,
    valor jsonb NOT NULL,
    descricao text,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.configuracoes OWNER TO mp_app;

--
-- Name: equipes_atendimento; Type: TABLE; Schema: public; Owner: mp_app
--

CREATE TABLE public.equipes_atendimento (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    nome character varying(150) NOT NULL,
    setor_id uuid,
    descricao text,
    ativo boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.equipes_atendimento OWNER TO mp_app;

--
-- Name: formularios; Type: TABLE; Schema: public; Owner: mp_app
--

CREATE TABLE public.formularios (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    categoria_id uuid NOT NULL,
    nome character varying(150) NOT NULL,
    descricao text,
    versao integer DEFAULT 1,
    ativo boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.formularios OWNER TO mp_app;

--
-- Name: historico_chamados; Type: TABLE; Schema: public; Owner: mp_app
--

CREATE TABLE public.historico_chamados (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    chamado_id uuid NOT NULL,
    usuario_id uuid,
    acao character varying(100) NOT NULL,
    descricao text NOT NULL,
    status_anterior character varying(30),
    status_novo character varying(30),
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.historico_chamados OWNER TO mp_app;

--
-- Name: mensagens_chamados; Type: TABLE; Schema: public; Owner: mp_app
--

CREATE TABLE public.mensagens_chamados (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    chamado_id uuid NOT NULL,
    autor_id uuid NOT NULL,
    conteudo text NOT NULL,
    tipo character varying(30) DEFAULT 'texto'::character varying,
    eh_nota_interna boolean DEFAULT false,
    lida boolean DEFAULT false,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.mensagens_chamados OWNER TO mp_app;

--
-- Name: notificacoes; Type: TABLE; Schema: public; Owner: mp_app
--

CREATE TABLE public.notificacoes (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    usuario_id uuid NOT NULL,
    chamado_id uuid,
    titulo character varying(150) NOT NULL,
    mensagem text NOT NULL,
    tipo character varying(50) DEFAULT 'info'::character varying,
    lida boolean DEFAULT false,
    link character varying(255),
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.notificacoes OWNER TO mp_app;

--
-- Name: perfis; Type: TABLE; Schema: public; Owner: mp_app
--

CREATE TABLE public.perfis (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    codigo character varying(50) NOT NULL,
    nome character varying(100) NOT NULL,
    descricao text,
    permissoes jsonb DEFAULT '[]'::jsonb,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.perfis OWNER TO mp_app;

--
-- Name: respostas_formulario; Type: TABLE; Schema: public; Owner: mp_app
--

CREATE TABLE public.respostas_formulario (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    chamado_id uuid NOT NULL,
    dados jsonb DEFAULT '{}'::jsonb NOT NULL,
    colaboradores_acesso jsonb DEFAULT '[]'::jsonb,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.respostas_formulario OWNER TO mp_app;

--
-- Name: seq_chamados_protocolo; Type: SEQUENCE; Schema: public; Owner: mp_app
--

CREATE SEQUENCE public.seq_chamados_protocolo
    START WITH 1000
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.seq_chamados_protocolo OWNER TO mp_app;

--
-- Name: setores; Type: TABLE; Schema: public; Owner: mp_app
--

CREATE TABLE public.setores (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    nome character varying(150) NOT NULL,
    sigla character varying(50) NOT NULL,
    eh_setor_atendimento boolean DEFAULT false,
    ativo boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.setores OWNER TO mp_app;

--
-- Name: usuarios; Type: TABLE; Schema: public; Owner: mp_app
--

CREATE TABLE public.usuarios (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    nome character varying(200) NOT NULL,
    re character varying(50) NOT NULL,
    login character varying(100) NOT NULL,
    email character varying(150),
    senha_hash character varying(255) NOT NULL,
    perfil_id uuid NOT NULL,
    setor_id uuid,
    ativo boolean DEFAULT true,
    pode_atender boolean DEFAULT false,
    cargo character varying(100),
    telefone_ramal character varying(50),
    avatar_url character varying(255),
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.usuarios OWNER TO mp_app;

--
-- Name: usuarios_equipes; Type: TABLE; Schema: public; Owner: mp_app
--

CREATE TABLE public.usuarios_equipes (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    usuario_id uuid NOT NULL,
    equipe_id uuid NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.usuarios_equipes OWNER TO mp_app;

--
-- Data for Name: anexos; Type: TABLE DATA; Schema: public; Owner: mp_app
--

COPY public.anexos (id, chamado_id, mensagem_id, nome_original, nome_arquivo, caminho, mime_type, tamanho_bytes, enviado_por_id, created_at) FROM stdin;
\.


--
-- Data for Name: atribuicoes_chamados; Type: TABLE DATA; Schema: public; Owner: mp_app
--

COPY public.atribuicoes_chamados (id, chamado_id, tecnico_anterior_id, tecnico_novo_id, atribuido_por_id, motivo, created_at) FROM stdin;
\.


--
-- Data for Name: auditoria; Type: TABLE DATA; Schema: public; Owner: mp_app
--

COPY public.auditoria (id, usuario_id, acao, entidade, entidade_id, dados_anteriores, dados_novos, ip, user_agent, created_at) FROM stdin;
440af822-54da-4e39-ae3f-7cb809115763	bb70d913-9e9e-48a1-b07b-a744998f601a	login	usuarios	bb70d913-9e9e-48a1-b07b-a744998f601a	\N	{"login": "master.admin"}	127.0.0.1	Mozilla/5.0 (Windows NT; Windows NT 10.0; pt-BR) WindowsPowerShell/5.1.22621.4435	2026-10-26 08:34:06.083297-03
5f5c0dce-49ca-479b-b071-09621fd7ca73	3de5a022-11b4-414d-92b0-9157e56abd52	login	usuarios	3de5a022-11b4-414d-92b0-9157e56abd52	\N	{"login": "marina.santos"}	127.0.0.1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36	2026-10-26 08:38:09.535726-03
f43c971c-5524-4946-90a4-03833c862bda	e1eaa64d-b091-414e-ac53-f442f7170db3	login	usuarios	e1eaa64d-b091-414e-ac53-f442f7170db3	\N	{"login": "carlos.mendes"}	127.0.0.1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36	2026-10-26 08:38:17.333304-03
c02301e4-3ede-4f58-9ff5-70c3c7046701	3de5a022-11b4-414d-92b0-9157e56abd52	login	usuarios	3de5a022-11b4-414d-92b0-9157e56abd52	\N	{"login": "marina.santos"}	127.0.0.1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36	2026-10-26 08:38:34.817896-03
c6eb9c53-ac98-40d2-83ca-3b9e1e2c8c1d	3de5a022-11b4-414d-92b0-9157e56abd52	abertura_chamado	chamados	6e13563d-c92c-47c9-b223-be1bb7eba630	\N	{"protocolo": "SC-202610-1000"}	127.0.0.1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36	2026-10-26 08:38:50.841356-03
9e617f3b-a20d-4286-9b6b-8a4fbd746cb4	e1eaa64d-b091-414e-ac53-f442f7170db3	login	usuarios	e1eaa64d-b091-414e-ac53-f442f7170db3	\N	{"login": "carlos.mendes"}	127.0.0.1	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36	2026-10-26 08:38:54.994489-03
b8057544-f348-4590-80ae-ac64a169546f	e1eaa64d-b091-414e-ac53-f442f7170db3	login	usuarios	e1eaa64d-b091-414e-ac53-f442f7170db3	\N	{"login": "carlos.mendes"}	127.0.0.1	node	2026-10-26 08:41:12.427901-03
63e7a1b4-28df-4418-9ef2-ce151fb638dd	e1eaa64d-b091-414e-ac53-f442f7170db3	login	usuarios	e1eaa64d-b091-414e-ac53-f442f7170db3	\N	{"login": "carlos.mendes"}	127.0.0.1	node	2026-10-26 08:48:20.525066-03
2f11aab7-2107-46c4-8817-888be8c43575	e1eaa64d-b091-414e-ac53-f442f7170db3	login	usuarios	e1eaa64d-b091-414e-ac53-f442f7170db3	\N	{"login": "carlos.mendes"}	127.0.0.1	node	2026-10-26 08:51:00.569593-03
89ccea92-630d-4e5b-94e8-351e2497b3e6	e1eaa64d-b091-414e-ac53-f442f7170db3	login	usuarios	e1eaa64d-b091-414e-ac53-f442f7170db3	\N	{"login": "carlos.mendes"}	127.0.0.1	node	2026-10-26 08:51:09.638635-03
c728a6fa-0df3-46e7-bd10-27f4cee87e61	e1eaa64d-b091-414e-ac53-f442f7170db3	login	usuarios	e1eaa64d-b091-414e-ac53-f442f7170db3	\N	{"login": "carlos.mendes"}	127.0.0.1	node	2026-10-26 08:53:58.035254-03
b1938385-6dd6-4e0b-8017-8968d0781797	3de5a022-11b4-414d-92b0-9157e56abd52	login	usuarios	3de5a022-11b4-414d-92b0-9157e56abd52	\N	{"login": "marina.santos"}	127.0.0.1	node	2026-10-26 08:54:07.200123-03
99e0b685-720e-40a2-9606-ed263d1a03b3	3de5a022-11b4-414d-92b0-9157e56abd52	login	usuarios	3de5a022-11b4-414d-92b0-9157e56abd52	\N	{"login": "marina.santos"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36	2026-10-26 09:01:41.387857-03
e8b03ef6-51b6-4c8a-b2bf-54d743c0d0ef	e1eaa64d-b091-414e-ac53-f442f7170db3	login	usuarios	e1eaa64d-b091-414e-ac53-f442f7170db3	\N	{"login": "carlos.mendes"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36	2026-10-26 09:01:47.918663-03
42202a60-f706-4652-9da5-5437f1a92962	bb70d913-9e9e-48a1-b07b-a744998f601a	login	usuarios	bb70d913-9e9e-48a1-b07b-a744998f601a	\N	{"login": "master.admin"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-10-26 10:49:03.56701-03
99c30fd3-7c7a-4208-8c38-dd1a5a574d15	bb70d913-9e9e-48a1-b07b-a744998f601a	edicao_setor	setores	15ac3eea-1074-48c1-b265-6a3753eed76f	{"id": "15ac3eea-1074-48c1-b265-6a3753eed76f", "nome": "Patrimônio", "ativo": true, "sigla": "PATRIMONIO", "created_at": "2026-10-26T11:31:24.417Z", "updated_at": "2026-10-26T11:31:24.417Z", "eh_setor_atendimento": true}	{"id": "15ac3eea-1074-48c1-b265-6a3753eed76f", "nome": "Almoxarifado", "ativo": true, "sigla": "ALMOX", "created_at": "2026-10-26T11:31:24.417Z", "updated_at": "2026-10-26T13:49:54.556Z", "eh_setor_atendimento": false}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-10-26 10:49:54.558675-03
ebf570d0-7c5e-4566-a377-c1248bc0db7e	bb70d913-9e9e-48a1-b07b-a744998f601a	edicao_setor	setores	e717dfb5-3c63-436a-b5de-d261aeae70d5	{"id": "e717dfb5-3c63-436a-b5de-d261aeae70d5", "nome": "Engenharia Clínica", "ativo": true, "sigla": "ENG_CLINICA", "created_at": "2026-10-26T11:31:24.417Z", "updated_at": "2026-10-26T11:31:24.417Z", "eh_setor_atendimento": true}	{"id": "e717dfb5-3c63-436a-b5de-d261aeae70d5", "nome": "Engenharia Clínica", "ativo": true, "sigla": "ENG_CLINICA", "created_at": "2026-10-26T11:31:24.417Z", "updated_at": "2026-10-26T13:50:09.048Z", "eh_setor_atendimento": false}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-10-26 10:50:09.049501-03
0c154892-05b8-4cc7-9a56-339559b2caab	bb70d913-9e9e-48a1-b07b-a744998f601a	edicao_setor	setores	8c5ce863-2714-4191-9de4-456a30ec1df4	{"id": "8c5ce863-2714-4191-9de4-456a30ec1df4", "nome": "Manutenção Predial", "ativo": true, "sigla": "MANUTENCAO", "created_at": "2026-10-26T11:31:24.416Z", "updated_at": "2026-10-26T11:31:24.416Z", "eh_setor_atendimento": true}	{"id": "8c5ce863-2714-4191-9de4-456a30ec1df4", "nome": "Manutenção", "ativo": true, "sigla": "MANUTENCAO", "created_at": "2026-10-26T11:31:24.416Z", "updated_at": "2026-10-26T13:50:15.980Z", "eh_setor_atendimento": true}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-10-26 10:50:15.981608-03
51622253-ff1a-4e9d-8ed2-6223d852b677	bb70d913-9e9e-48a1-b07b-a744998f601a	edicao_setor	setores	06e91448-3c26-4539-8daf-5f81cc1b67f7	{"id": "06e91448-3c26-4539-8daf-5f81cc1b67f7", "nome": "Posto de Enfermagem 3º Andar", "ativo": true, "sigla": "ENFERMAGEM_3", "created_at": "2026-10-26T11:31:24.419Z", "updated_at": "2026-10-26T11:31:24.419Z", "eh_setor_atendimento": false}	{"id": "06e91448-3c26-4539-8daf-5f81cc1b67f7", "nome": "UCTI", "ativo": true, "sigla": "UCTI", "created_at": "2026-10-26T11:31:24.419Z", "updated_at": "2026-10-26T13:50:30.366Z", "eh_setor_atendimento": false}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-10-26 10:50:30.411504-03
52dfa854-9485-46a7-b644-ffb4875f31f9	bb70d913-9e9e-48a1-b07b-a744998f601a	edicao_setor	setores	ea8aeac7-71f5-461e-b58d-6cbc361d8809	{"id": "ea8aeac7-71f5-461e-b58d-6cbc361d8809", "nome": "Recepção Central", "ativo": true, "sigla": "RECEPCAO", "created_at": "2026-10-26T11:31:24.419Z", "updated_at": "2026-10-26T11:31:24.419Z", "eh_setor_atendimento": false}	{"id": "ea8aeac7-71f5-461e-b58d-6cbc361d8809", "nome": "Internação convenios", "ativo": true, "sigla": "INTERNACAO CONV", "created_at": "2026-10-26T11:31:24.419Z", "updated_at": "2026-10-26T13:51:00.055Z", "eh_setor_atendimento": false}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-10-26 10:51:00.056214-03
62bf43c6-814c-4400-bb61-071840ceb170	bb70d913-9e9e-48a1-b07b-a744998f601a	edicao_setor	setores	80556ff0-4871-457b-b3c0-67b66857582b	{"id": "80556ff0-4871-457b-b3c0-67b66857582b", "nome": "Farmácia Hospitalar", "ativo": true, "sigla": "FARMACIA", "created_at": "2026-10-26T11:31:24.420Z", "updated_at": "2026-10-26T11:31:24.420Z", "eh_setor_atendimento": false}	{"id": "80556ff0-4871-457b-b3c0-67b66857582b", "nome": "Farmácia", "ativo": true, "sigla": "FARMACIA", "created_at": "2026-10-26T11:31:24.420Z", "updated_at": "2026-10-26T13:51:06.394Z", "eh_setor_atendimento": false}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-10-26 10:51:06.435711-03
c54523ec-88b9-4151-9d20-ecf2ed4f24c4	6873de4f-bb32-49d7-a9d2-f9cdbb004028	login	usuarios	6873de4f-bb32-49d7-a9d2-f9cdbb004028	\N	{"login": "rafael"}	127.0.0.1	node	2026-10-26 11:09:04.353532-03
8fdcbe25-a59f-4c4e-87cc-aaee13556f36	fb735ad6-9795-498a-82b9-7d31d5da13d8	login	usuarios	fb735ad6-9795-498a-82b9-7d31d5da13d8	\N	{"login": "cristian"}	127.0.0.1	node	2026-10-26 11:09:04.488388-03
9af6ec4d-ff81-4618-a66b-2842704211fb	3de5a022-11b4-414d-92b0-9157e56abd52	login	usuarios	3de5a022-11b4-414d-92b0-9157e56abd52	\N	{"login": "marina.santos"}	127.0.0.1	node	2026-10-26 11:09:04.614336-03
9c8da7dd-5ab4-4898-b707-2056f1798212	bb70d913-9e9e-48a1-b07b-a744998f601a	edicao_setor	setores	e9c1a750-894d-4cfc-abb4-d50a6e427ca4	{"id": "e9c1a750-894d-4cfc-abb4-d50a6e427ca4", "nome": "Recursos Humanos", "ativo": true, "sigla": "RH", "created_at": "2026-10-26T11:31:24.420Z", "updated_at": "2026-10-26T11:31:24.420Z", "eh_setor_atendimento": false}	{"id": "e9c1a750-894d-4cfc-abb4-d50a6e427ca4", "nome": "Gestão de Pessoas", "ativo": true, "sigla": "GESTAO DE PESSOAS", "created_at": "2026-10-26T11:31:24.420Z", "updated_at": "2026-10-26T13:51:23.828Z", "eh_setor_atendimento": false}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-10-26 10:51:23.829245-03
d355e690-5012-4d3e-a6b3-00099821471a	bb70d913-9e9e-48a1-b07b-a744998f601a	edicao_usuario	usuarios	e1eaa64d-b091-414e-ac53-f442f7170db3	{"id": "e1eaa64d-b091-414e-ac53-f442f7170db3", "re": "00003", "nome": "Carlos Mendes", "ativo": true, "cargo": "Analista de Suporte de TI", "email": "carlos.mendes@santacasadepelotas.com.br", "login": "carlos.mendes", "setor_id": "03acb1b0-6362-4cb1-8852-dd15af922fa2", "perfil_id": "384a9efb-4181-4949-b5e7-ada7d10d85d5", "avatar_url": null, "created_at": "2026-10-26T11:31:24.562Z", "senha_hash": "$2a$10$tJSftPPDL.h4AxusLdraZuG2iQY0Cyfuz6.Y3X4FHB7xnrX/BGQ6i", "updated_at": "2026-10-26T11:31:24.562Z", "pode_atender": true, "telefone_ramal": null}	{"id": "e1eaa64d-b091-414e-ac53-f442f7170db3", "re": "10974", "nome": "Maicon Spitzer", "ativo": true, "cargo": "Analista TI", "email": "carlos.mendes@santacasadepelotas.com.br", "login": "maiconspitzer", "updated_at": "2026-10-26T13:52:14.667Z", "pode_atender": true}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-10-26 10:52:14.669677-03
566b0cb3-ff16-4347-bb8d-50afe72a600e	bb70d913-9e9e-48a1-b07b-a744998f601a	edicao_usuario	usuarios	6873de4f-bb32-49d7-a9d2-f9cdbb004028	{"id": "6873de4f-bb32-49d7-a9d2-f9cdbb004028", "re": "00004", "nome": "Lucas Ferreira", "ativo": true, "cargo": "Técnico de Redes e Infraestrutura", "email": "lucas.ferreira@santacasadepelotas.com.br", "login": "lucas.ferreira", "setor_id": "03acb1b0-6362-4cb1-8852-dd15af922fa2", "perfil_id": "384a9efb-4181-4949-b5e7-ada7d10d85d5", "avatar_url": null, "created_at": "2026-10-26T11:31:24.564Z", "senha_hash": "$2a$10$tJSftPPDL.h4AxusLdraZuG2iQY0Cyfuz6.Y3X4FHB7xnrX/BGQ6i", "updated_at": "2026-10-26T11:31:24.564Z", "pode_atender": true, "telefone_ramal": null}	{"id": "6873de4f-bb32-49d7-a9d2-f9cdbb004028", "re": "00004", "nome": "Rafael Pereira", "ativo": true, "cargo": "Técnico de Redes e Infraestrutura", "email": "lucas.ferreira@santacasadepelotas.com.br", "login": "rafael", "updated_at": "2026-10-26T13:52:38.276Z", "pode_atender": true}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-10-26 10:52:38.277665-03
31cb3016-db19-4048-81e6-4e66db196ee5	bb70d913-9e9e-48a1-b07b-a744998f601a	edicao_usuario	usuarios	fb735ad6-9795-498a-82b9-7d31d5da13d8	{"id": "fb735ad6-9795-498a-82b9-7d31d5da13d8", "re": "00005", "nome": "Fernanda Alves", "ativo": true, "cargo": "Analista de Sistemas e Banco de Dados", "email": "fernanda.alves@santacasadepelotas.com.br", "login": "fernanda.alves", "setor_id": "03acb1b0-6362-4cb1-8852-dd15af922fa2", "perfil_id": "384a9efb-4181-4949-b5e7-ada7d10d85d5", "avatar_url": null, "created_at": "2026-10-26T11:31:24.565Z", "senha_hash": "$2a$10$tJSftPPDL.h4AxusLdraZuG2iQY0Cyfuz6.Y3X4FHB7xnrX/BGQ6i", "updated_at": "2026-10-26T11:31:24.565Z", "pode_atender": true, "telefone_ramal": null}	{"id": "fb735ad6-9795-498a-82b9-7d31d5da13d8", "re": "00005", "nome": "Cristian Almeirda", "ativo": true, "cargo": "Analista de Sistemas e Banco de Dados", "email": "fernanda.alves@santacasadepelotas.com.br", "login": "cristian", "updated_at": "2026-10-26T13:52:55.508Z", "pode_atender": true}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-10-26 10:52:55.509533-03
284c90ab-29f2-4a41-b7c9-d5194a21bd84	bb70d913-9e9e-48a1-b07b-a744998f601a	edicao_usuario	usuarios	fb735ad6-9795-498a-82b9-7d31d5da13d8	{"id": "fb735ad6-9795-498a-82b9-7d31d5da13d8", "re": "00005", "nome": "Cristian Almeirda", "ativo": true, "cargo": "Analista de Sistemas e Banco de Dados", "email": "fernanda.alves@santacasadepelotas.com.br", "login": "cristian", "setor_id": "03acb1b0-6362-4cb1-8852-dd15af922fa2", "perfil_id": "384a9efb-4181-4949-b5e7-ada7d10d85d5", "avatar_url": null, "created_at": "2026-10-26T11:31:24.565Z", "senha_hash": "$2a$10$tJSftPPDL.h4AxusLdraZuG2iQY0Cyfuz6.Y3X4FHB7xnrX/BGQ6i", "updated_at": "2026-10-26T13:52:55.508Z", "pode_atender": true, "telefone_ramal": null}	{"id": "fb735ad6-9795-498a-82b9-7d31d5da13d8", "re": "00005", "nome": "Cristian Almeirda", "ativo": true, "cargo": "Analista de Redes", "email": "fernanda.alves@santacasadepelotas.com.br", "login": "cristian", "updated_at": "2026-10-26T13:53:05.402Z", "pode_atender": true}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-10-26 10:53:05.403069-03
7a37eb41-86ad-4c4d-9c66-0f9c6670f75f	bb70d913-9e9e-48a1-b07b-a744998f601a	edicao_usuario	usuarios	0778a025-2b8a-4276-a036-b2b176e76e24	{"id": "0778a025-2b8a-4276-a036-b2b176e76e24", "re": "00002", "nome": "Gestor de TI", "ativo": true, "cargo": "Gestor de Atendimento e Suporte", "email": "gestor.ti@santacasadepelotas.com.br", "login": "gestor.ti", "setor_id": "03acb1b0-6362-4cb1-8852-dd15af922fa2", "perfil_id": "514da07c-6a7f-49cd-a222-b75f0f7cb62a", "avatar_url": null, "created_at": "2026-10-26T11:31:24.559Z", "senha_hash": "$2a$10$tJSftPPDL.h4AxusLdraZuG2iQY0Cyfuz6.Y3X4FHB7xnrX/BGQ6i", "updated_at": "2026-10-26T11:31:24.559Z", "pode_atender": true, "telefone_ramal": null}	{"id": "0778a025-2b8a-4276-a036-b2b176e76e24", "re": "00002", "nome": "Gabriel Lang", "ativo": true, "cargo": "Gerente de T.I", "email": "gestor.ti@santacasadepelotas.com.br", "login": "gabriel", "updated_at": "2026-10-26T13:53:40.966Z", "pode_atender": true}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-10-26 10:53:41.008853-03
0c6276d3-d903-4327-8b5f-d1598eef46b7	3de5a022-11b4-414d-92b0-9157e56abd52	login	usuarios	3de5a022-11b4-414d-92b0-9157e56abd52	\N	{"login": "marina.santos"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-10-26 10:54:01.872003-03
ab63d541-34e6-4e48-8aa5-92026bedab97	bb70d913-9e9e-48a1-b07b-a744998f601a	login	usuarios	bb70d913-9e9e-48a1-b07b-a744998f601a	\N	{"login": "master.admin"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-10-26 10:54:39.706174-03
e6d79917-0759-41b0-b283-059518a698e5	bb70d913-9e9e-48a1-b07b-a744998f601a	login	usuarios	bb70d913-9e9e-48a1-b07b-a744998f601a	\N	{"login": "master.admin"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-10-26 10:54:46.759578-03
6b0f86e5-7c9e-41cb-b6c3-f306ca2e88b4	3de5a022-11b4-414d-92b0-9157e56abd52	login	usuarios	3de5a022-11b4-414d-92b0-9157e56abd52	\N	{"login": "marina.santos"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-10-26 10:58:53.676888-03
1509cf08-e8f6-47cc-8115-a8cfeb0c8d9d	bb70d913-9e9e-48a1-b07b-a744998f601a	login	usuarios	bb70d913-9e9e-48a1-b07b-a744998f601a	\N	{"login": "master.admin"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-10-26 10:59:16.710642-03
1d898cbb-3eb9-4c88-afc2-ef62e6157bb9	bb70d913-9e9e-48a1-b07b-a744998f601a	login	usuarios	bb70d913-9e9e-48a1-b07b-a744998f601a	\N	{"login": "master.admin"}	127.0.0.1	node	2026-10-26 11:09:03.943018-03
c6e971a4-e23f-4cc6-9120-36a3d3ee7618	0778a025-2b8a-4276-a036-b2b176e76e24	login	usuarios	0778a025-2b8a-4276-a036-b2b176e76e24	\N	{"login": "gabriel"}	127.0.0.1	node	2026-10-26 11:09:04.094022-03
4097fd79-7517-4986-9907-00ba913bc5e8	e1eaa64d-b091-414e-ac53-f442f7170db3	login	usuarios	e1eaa64d-b091-414e-ac53-f442f7170db3	\N	{"login": "maiconspitzer"}	127.0.0.1	node	2026-10-26 11:09:04.231366-03
98f5609b-5262-429f-91f9-9be873aba749	e1eaa64d-b091-414e-ac53-f442f7170db3	login	usuarios	e1eaa64d-b091-414e-ac53-f442f7170db3	\N	{"login": "maiconspitzer"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-10-26 11:19:23.25712-03
090fcafb-7fe4-41fe-8d69-c234980d1eb0	e1eaa64d-b091-414e-ac53-f442f7170db3	login	usuarios	e1eaa64d-b091-414e-ac53-f442f7170db3	\N	{"login": "maiconspitzer"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-10-26 14:10:51.677652-03
0e7703d4-47e2-44a3-a900-089b7b7ab910	0778a025-2b8a-4276-a036-b2b176e76e24	login	usuarios	0778a025-2b8a-4276-a036-b2b176e76e24	\N	{"login": "gabriel"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Safari/537.36	2026-10-28 07:23:21.191555-03
bd186762-b042-4bf8-93cc-840bab11b9b9	0778a025-2b8a-4276-a036-b2b176e76e24	login	usuarios	0778a025-2b8a-4276-a036-b2b176e76e24	\N	{"login": "gabriel"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Safari/537.36	2026-10-28 07:27:58.549822-03
03ed727c-25a9-4da8-864d-ae90dc538aaa	3de5a022-11b4-414d-92b0-9157e56abd52	login	usuarios	3de5a022-11b4-414d-92b0-9157e56abd52	\N	{"login": "marina.santos"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Safari/537.36	2026-10-28 07:28:04.063626-03
30e28f2e-968f-4b79-8be4-c1acfc375983	e1eaa64d-b091-414e-ac53-f442f7170db3	login	usuarios	e1eaa64d-b091-414e-ac53-f442f7170db3	\N	{"login": "maiconspitzer"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Safari/537.36	2026-10-28 07:28:24.928422-03
ea5d1e17-36d3-4ef5-a9c4-51f06ce57e61	3de5a022-11b4-414d-92b0-9157e56abd52	login	usuarios	3de5a022-11b4-414d-92b0-9157e56abd52	\N	{"login": "marina.santos"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Safari/537.36	2026-10-28 08:03:24.504605-03
34dc2aa8-2d99-4c2c-a0fb-06e51292cfb2	e1eaa64d-b091-414e-ac53-f442f7170db3	login	usuarios	e1eaa64d-b091-414e-ac53-f442f7170db3	\N	{"login": "maiconspitzer"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Safari/537.36	2026-10-28 08:32:06.844791-03
9c15171d-8a24-44e0-813f-579d97f277c5	e1eaa64d-b091-414e-ac53-f442f7170db3	login	usuarios	e1eaa64d-b091-414e-ac53-f442f7170db3	\N	{"login": "maiconspitzer"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 07:57:36.88821-03
f2b53a4d-640f-4e09-b0fc-0166afcd2bdd	3de5a022-11b4-414d-92b0-9157e56abd52	login	usuarios	3de5a022-11b4-414d-92b0-9157e56abd52	\N	{"login": "marina.santos"}	10.101.2.4	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Safari/537.36	2026-11-03 08:02:38.463004-03
2b9eb99e-3a76-42ef-8acd-66fa7688b3f6	fb735ad6-9795-498a-82b9-7d31d5da13d8	login	usuarios	fb735ad6-9795-498a-82b9-7d31d5da13d8	\N	{"login": "cristian"}	10.101.2.4	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Safari/537.36	2026-11-03 08:06:31.512438-03
ae8480a2-5583-41ea-a293-9ef86aa80cbc	3de5a022-11b4-414d-92b0-9157e56abd52	login	usuarios	3de5a022-11b4-414d-92b0-9157e56abd52	\N	{"login": "marina.santos"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 09:16:23.189488-03
ebafedd2-897e-476f-a581-de9d77ba7591	3de5a022-11b4-414d-92b0-9157e56abd52	abertura_chamado	chamados	253ec3f6-98c6-4bfe-9c62-f65d8e7d2b59	\N	{"protocolo": "SC-202611-1003"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 09:17:29.901128-03
\.


--
-- Data for Name: avaliacoes; Type: TABLE DATA; Schema: public; Owner: mp_app
--

COPY public.avaliacoes (id, chamado_id, usuario_id, nota, comentario, created_at) FROM stdin;
\.


--
-- Data for Name: base_conhecimento; Type: TABLE DATA; Schema: public; Owner: mp_app
--

COPY public.base_conhecimento (id, categoria_id, titulo, conteudo, resumo, tags, palavras_chave, visualizacoes, util_sim, util_nao, ativo, criado_por_id, created_at, updated_at) FROM stdin;
f82ed2e4-7dc3-471a-9bb4-5f65dd10d306	\N	Como encontrar o VNC ou IP do seu computador	Para que a equipe de TI possa realizar o acesso remoto e resolver seu problema com agilidade, você precisa informar o endereço de VNC:\n1. Olhe no canto inferior direito da tela (perto do relógio do Windows).\n2. Procure pelo ícone azul com a letra "V" ou um símbolo de monitor.\n3. Posicione o mouse sobre o ícone ou clique com o botão direito: o endereço IP aparecerá (ex: 10.0.15.82 ou TI-BC-02).\n4. Informe esse número no formulário de chamado.\nCaso o ícone não esteja visível, você também pode abrir o menu Iniciar e digitar "VNC" ou "Meu IP".	Para que a equipe de TI possa realizar o acesso remoto e resolver seu problema com agilidade, você precisa informar o endereço de VNC:\n1. Olhe no cant...	{vnc,ip,acesso_remoto,suporte}	{vnc,ip,"numero vnc","onde fica o vnc","acesso remoto","endereço do computador"}	0	0	0	t	\N	2026-10-26 08:31:24.590989-03	2026-10-26 08:31:24.590989-03
fe9b4d4f-1930-46be-96b9-388aa2233bee	\N	Impressora com luz vermelha piscando ou não imprimindo	Quando a impressora estiver apresentando luz vermelha piscando:\n1. **Verifique o papel**: Abra a bandeja principal e confira se há folhas presas ou amassadas no rolete.\n2. **Confira a tampa**: Certifique-se de que a tampa frontal do toner está completamente travada.\n3. **Reinicie o equipamento**: Desligue a impressora no botão de energia, aguarde 10 segundos e ligue novamente.\n4. **Cabo de rede**: Verifique se o cabo azul de rede atrás da impressora está com as luzinhas verde/laranja acesas.\nSe após esses passos a luz vermelha continuar piscando, abra um chamado na categoria "Hardware e Rede" informando o número do patrimônio da impressora.	Quando a impressora estiver apresentando luz vermelha piscando:\n1. **Verifique o papel**: Abra a bandeja principal e confira se há folhas presas ou am...	{impressora,"luz vermelha","papel preso",hardware}	{impressora,"luz vermelha","não imprime",impressao,"papel preso",toner}	0	0	0	t	\N	2026-10-26 08:31:24.593046-03	2026-10-26 08:31:24.593046-03
81cd548b-ec8b-43e4-b912-6bacfc9c12a2	\N	Como solicitar acesso e novos logins de colaboradores	Para solicitar novos logins para funcionários da Santa Casa:\n1. Utilize a categoria **"Solicitar Login"** na tela inicial do Sistech Desk.\n2. Você pode solicitar acesso para múltiplos colaboradores no mesmo chamado clicando no botão **"Adicionar Colaborador"**.\n3. Preencha nome completo, R.E. e o perfil desejado no sistema (ex: SISHOS, PEP, E-mail).\n4. A TI processará as credenciais de forma segura. A primeira senha será temporária e exigirá troca obrigatória no primeiro login.	Para solicitar novos logins para funcionários da Santa Casa:\n1. Utilize a categoria **"Solicitar Login"** na tela inicial do Sistech Desk.\n2. Você pod...	{login,senha,"novo usuario",acesso,sishos,re}	{login,"criar login",senha,"novo acesso","adicionar usuario","novo funcionario"}	0	0	0	t	\N	2026-10-26 08:31:24.593654-03	2026-10-26 08:31:24.593654-03
f8fb7000-46db-417d-ac97-101908fac6d9	\N	Como abrir chamados e prazos de SLA de atendimento	O Sistech Desk possui diferentes prazos de atendimento (SLA) conforme a gravidade e categoria:\n- **Software crítico (PEP/SISHOS fora do ar)**: Triagem imediata e atendimento prioritário em até 2 horas.\n- **Hardware e Rede**: Atendimento em até 8 horas úteis.\n- **Solicitação de Login**: Conclusão em até 24 horas úteis.\n- **Relatórios Gerenciais**: Elaboração em até 48 horas úteis.\n- **Novos Programas e Automações**: Análise de viabilidade em até 72 horas úteis.\nAcompanhe sempre o histórico e mensagens dentro do chamado.	O Sistech Desk possui diferentes prazos de atendimento (SLA) conforme a gravidade e categoria:\n- **Software crítico (PEP/SISHOS fora do ar)**: Triagem...	{sla,prazos,"abrir chamado",regras}	{prazo,sla,tempo,demora,urgente,"regras de atendimento"}	0	0	0	t	\N	2026-10-26 08:31:24.594218-03	2026-10-26 08:31:24.594218-03
\.


--
-- Data for Name: campos_formulario; Type: TABLE DATA; Schema: public; Owner: mp_app
--

COPY public.campos_formulario (id, formulario_id, nome_campo, rotulo, tipo_campo, obrigatorio, placeholder, opcoes, ordem, largura, validacao, created_at) FROM stdin;
603f10e0-824a-4c1d-bc5b-8af4ac3b286c	84c2e424-e5f4-4205-a8f5-8684daa9c9ad	sistema_problema	Sistema com Problema	select	t	\N	["SISHOS / PEP", "PEP Enfermagem", "Sistema Financeiro", "Prontuário Eletrônico", "Laboratório", "Outro"]	1	full	{}	2026-10-26 08:31:24.573812-03
c911afdc-92de-470f-a2ac-65ee6ea4543f	84c2e424-e5f4-4205-a8f5-8684daa9c9ad	vnc_computador	VNC ou Identificação do Computador	text	t	Ex: 10.0.12.45 ou TI-BC-02	\N	2	full	{}	2026-10-26 08:31:24.575885-03
bae7c18a-c560-41f4-99aa-01cc391baf96	84c2e424-e5f4-4205-a8f5-8684daa9c9ad	mensagem_erro	Mensagem de Erro Exibida (se houver)	textarea	f	Copie a mensagem exata ou código de erro exibido	\N	3	full	{}	2026-10-26 08:31:24.576638-03
19ccbe4e-d9c2-4cdb-9192-eb1b0a790aa5	5eb7bc41-213f-4bd4-b4c9-9012e5fcac68	tipo_equipamento	Tipo de Equipamento ou Serviço	select	t	\N	["Impressora Laser / Térmica", "Computador / Monitor", "Ponto de Rede / Sem Internet", "Telefone IP / Ramal", "Leitor de Código de Barras", "No-Break / Estabilizador"]	1	full	{}	2026-10-26 08:31:24.579037-03
7cf45482-2928-49cb-b86b-4f22757191e6	5eb7bc41-213f-4bd4-b4c9-9012e5fcac68	identificacao_equipamento	Identificação ou Patrimônio do Equipamento	text	t	Ex: PAT-01492 ou Zebra Posto 3	\N	2	full	{}	2026-10-26 08:31:24.579749-03
e0e5d3a8-6a5d-4b64-b5a0-55a5f78bcc85	5eb7bc41-213f-4bd4-b4c9-9012e5fcac68	localizacao_exata	Localização Exata na Unidade	text	t	Ex: Balcão de triagem ao lado do leito 4	\N	3	full	{}	2026-10-26 08:31:24.580437-03
c5ae4995-3b73-441b-9ffd-64d01a506bec	12dbfa1b-7dcf-4e6a-a548-195b336e9488	sistema_alvo	Sistema para o qual deseja acesso	select	t	\N	["SISHOS / PEP", "Windows / Domínio", "E-mail Institucional", "Sistema Farmácia", "Painel de Fichas"]	1	full	{}	2026-10-26 08:31:24.582534-03
5cc8e3ab-5d68-4b5c-a622-8711f93aa133	12dbfa1b-7dcf-4e6a-a548-195b336e9488	tipo_acesso	Tipo de Acesso Necessário	select	t	\N	["Acesso Padrão do Setor", "Consulta e Evolução", "Acesso Médico / Prescrição", "Administrativo / Faturamento"]	2	full	{}	2026-10-26 08:31:24.583047-03
be88e349-0dc5-4246-82a5-2f2cdf1ea66f	12dbfa1b-7dcf-4e6a-a548-195b336e9488	justificativa	Justificativa do Acesso	textarea	t	Motivo da liberação, ex: novo colaborador contratado para o plantão	\N	3	full	{}	2026-10-26 08:31:24.5836-03
61dfb2e7-edf0-4fc0-8fbf-b678a43ee6a8	67f6b965-15bc-4168-b47f-21dc7563498b	titulo_relatorio	Título do Relatório	text	t	Ex: Relatório de Atendimentos por Convênio	\N	1	full	{}	2026-10-26 08:31:24.585378-03
70b3ecdd-231e-4147-8cfc-5c6ebef7ad69	67f6b965-15bc-4168-b47f-21dc7563498b	sistema_origem	Sistema ou Módulo de Origem dos Dados	text	t	Ex: SISHOS / PEP — Módulo de Internação	\N	2	full	{}	2026-10-26 08:31:24.585865-03
45966f7a-f609-4665-9e6b-db1a6e725b28	67f6b965-15bc-4168-b47f-21dc7563498b	necessidades_relatorio	O que é necessário para o relatório?	textarea	t	Descreva quais informações devem aparecer no relatório. Ex.: número do atendimento, nome do paciente, data, setor, convênio, profissional responsável, valores, totais...	\N	3	full	{}	2026-10-26 08:31:24.586348-03
4fbb5af7-59d5-462b-8960-59859eb23e21	67f6b965-15bc-4168-b47f-21dc7563498b	filtros_necessarios	Filtros Necessários	textarea	f	Ex.: Período inicial e final, setor, convênio, médico, tipo de atendimento, situação...	\N	4	full	{}	2026-10-26 08:31:24.586818-03
7752bdb6-b043-4bbc-8cb7-aa1195b12dba	f36661c1-52d5-489a-972c-0d873963d193	descreva_software	Descreva o Novo Software	textarea	t	Descreva o software que deseja desenvolver, sua finalidade, quais funcionalidades deverá possuir e qual problema pretende resolver.	\N	1	full	{}	2026-10-26 08:31:24.589173-03
eec7e8e9-dc11-428a-8ee2-0a90d11b03c4	f36661c1-52d5-489a-972c-0d873963d193	processo_atual	Como o Processo Funciona Atualmente?	textarea	t	Explique como essa atividade é realizada hoje. Ex.: planilhas de Excel, formulários impressos, controles manuais, mensagens ou sistemas existentes.	\N	2	full	{}	2026-10-26 08:31:24.58968-03
f625fa27-a0e9-4f61-81c6-1470dd14157a	f36661c1-52d5-489a-972c-0d873963d193	beneficios_esperados	Benefícios Esperados para a Santa Casa	textarea	t	Descreva os benefícios esperados. Ex.: redução de retrabalho, economia de tempo, melhoria dos processos, segurança das informações e maior eficiência.	\N	3	full	{}	2026-10-26 08:31:24.590142-03
\.


--
-- Data for Name: categorias; Type: TABLE DATA; Schema: public; Owner: mp_app
--

COPY public.categorias (id, nome, slug, descricao, icone, setor_responsavel_id, sla_horas, ativo, ordem, created_at) FROM stdin;
6d083122-23ff-443d-82df-82d039bd15b9	Software	software	Falhas de sistemas hospitalares (SISHOS, PEP, Tasy, MV), lentidão, travamentos e erros em tela	Monitor	03acb1b0-6362-4cb1-8852-dd15af922fa2	12	t	1	2026-10-26 08:31:24.568528-03
dcf9b6a2-eba4-4636-a7b7-2703d837c557	Hardware e Rede	hardware-rede	Problemas físicos em computadores, impressoras com defeito, cabeamento, pontos de rede e internet	Wifi	03acb1b0-6362-4cb1-8852-dd15af922fa2	8	t	2	2026-10-26 08:31:24.577411-03
771b1846-e214-4758-81bb-6c1e024e3580	Solicitar Login	solicitar-login	Criação de novos acessos, permissões, troca de setor ou liberação para múltiplos colaboradores	UserPlus	03acb1b0-6362-4cb1-8852-dd15af922fa2	24	t	3	2026-10-26 08:31:24.581123-03
fb18b224-67b7-4dcc-86f6-603ddc2cabd2	Relatório	relatorio	Solicitação de relatórios gerenciais, extração de dados clínicos ou financeiros em Excel, PDF ou BI	FileSpreadsheet	03acb1b0-6362-4cb1-8852-dd15af922fa2	48	t	4	2026-10-26 08:31:24.584087-03
61a29342-8912-40e6-ae23-8f9393b86926	Novo Software	novo-programa	Propostas de novas ferramentas, sistemas e automação de processos hospitalares	Code	03acb1b0-6362-4cb1-8852-dd15af922fa2	72	t	5	2026-10-26 08:31:24.587281-03
\.


--
-- Data for Name: chamados; Type: TABLE DATA; Schema: public; Owner: mp_app
--

COPY public.chamados (id, protocolo, categoria_id, setor_solicitante_id, setor_atendimento_id, solicitante_id, tecnico_id, prioridade, status, titulo, descricao, vnc_ou_ip, solucao, data_primeira_resposta, data_resolucao, data_conclusao, prazo_limite, created_at, updated_at) FROM stdin;
aba1784c-5873-4634-a6c8-ab489aee0354	SC-202610-1001	dcf9b6a2-eba4-4636-a7b7-2703d837c557	95922cde-a836-4db2-af99-bf8872c5ab37	03acb1b0-6362-4cb1-8852-dd15af922fa2	3de5a022-11b4-414d-92b0-9157e56abd52	e1eaa64d-b091-414e-ac53-f442f7170db3	alta	em_atendimento	Impressora do Bloco Cirúrgico travada com luz piscando	A impressora de etiquetas do posto de enfermagem do Bloco Cirúrgico parou de imprimir guias de pacientes.	10.0.14.32	\N	\N	\N	\N	\N	2026-10-26 08:31:24.596508-03	2026-10-26 08:31:24.596508-03
1df10e8e-fb11-447a-9be4-d3a085bb701a	SC-202610-1002	6d083122-23ff-443d-82df-82d039bd15b9	95922cde-a836-4db2-af99-bf8872c5ab37	03acb1b0-6362-4cb1-8852-dd15af922fa2	3de5a022-11b4-414d-92b0-9157e56abd52	\N	media	aberto	Erro ao salvar evolução de enfermagem no PEP	Aparece aviso de bloqueio de registro ao tentar salvar a evolução do leito 12.	10.0.14.35	\N	\N	\N	\N	\N	2026-10-26 08:31:24.614598-03	2026-10-26 08:31:24.614598-03
6e13563d-c92c-47c9-b223-be1bb7eba630	SC-202610-1000	6d083122-23ff-443d-82df-82d039bd15b9	95922cde-a836-4db2-af99-bf8872c5ab37	03acb1b0-6362-4cb1-8852-dd15af922fa2	3de5a022-11b4-414d-92b0-9157e56abd52	\N	media	aberto	teste	teste	0.214	\N	\N	\N	\N	2026-10-26 20:38:50.826-03	2026-10-26 08:38:50.826913-03	2026-10-26 08:38:50.826913-03
253ec3f6-98c6-4bfe-9c62-f65d8e7d2b59	SC-202611-1003	6d083122-23ff-443d-82df-82d039bd15b9	15ac3eea-1074-48c1-b265-6a3753eed76f	03acb1b0-6362-4cb1-8852-dd15af922fa2	3de5a022-11b4-414d-92b0-9157e56abd52	\N	media	aberto	teste	teste	0.120	\N	\N	\N	\N	2026-11-03 21:17:29.875-03	2026-11-03 09:17:29.875337-03	2026-11-03 09:17:29.875337-03
\.


--
-- Data for Name: configuracoes; Type: TABLE DATA; Schema: public; Owner: mp_app
--

COPY public.configuracoes (id, chave, valor, descricao, updated_at) FROM stdin;
\.


--
-- Data for Name: equipes_atendimento; Type: TABLE DATA; Schema: public; Owner: mp_app
--

COPY public.equipes_atendimento (id, nome, setor_id, descricao, ativo, created_at) FROM stdin;
6b69b5e5-c3db-4340-8feb-ddd5673ea1b7	Suporte N1 & Helpdesk	03acb1b0-6362-4cb1-8852-dd15af922fa2	Atendimento a incidentes de software, hardware e login	t	2026-10-26 08:31:24.423159-03
8e6155a9-dd7d-4a69-8a4c-a75776128468	Suporte N1 & Helpdesk	96e641c0-36e9-434b-b1d2-6c0382931b7c	Atendimento a incidentes de software, hardware e login	t	2026-10-26 10:55:43.410669-03
\.


--
-- Data for Name: formularios; Type: TABLE DATA; Schema: public; Owner: mp_app
--

COPY public.formularios (id, categoria_id, nome, descricao, versao, ativo, created_at) FROM stdin;
84c2e424-e5f4-4205-a8f5-8684daa9c9ad	6d083122-23ff-443d-82df-82d039bd15b9	Formulário de Software	Campos específicos para atendimento de Software	1	t	2026-10-26 08:31:24.571528-03
5eb7bc41-213f-4bd4-b4c9-9012e5fcac68	dcf9b6a2-eba4-4636-a7b7-2703d837c557	Formulário de Hardware e Rede	Campos específicos para atendimento de Hardware e Rede	1	t	2026-10-26 08:31:24.578241-03
12dbfa1b-7dcf-4e6a-a548-195b336e9488	771b1846-e214-4758-81bb-6c1e024e3580	Formulário de Solicitar Login	Campos específicos para atendimento de Solicitar Login	1	t	2026-10-26 08:31:24.581895-03
67f6b965-15bc-4168-b47f-21dc7563498b	fb18b224-67b7-4dcc-86f6-603ddc2cabd2	Formulário de Relatório	Campos específicos para atendimento de Relatório	1	t	2026-10-26 08:31:24.584791-03
f36661c1-52d5-489a-972c-0d873963d193	61a29342-8912-40e6-ae23-8f9393b86926	Formulário de Novo Software	Campos específicos para atendimento de Novo Software	1	t	2026-10-26 08:31:24.587881-03
\.


--
-- Data for Name: historico_chamados; Type: TABLE DATA; Schema: public; Owner: mp_app
--

COPY public.historico_chamados (id, chamado_id, usuario_id, acao, descricao, status_anterior, status_novo, created_at) FROM stdin;
a1d972b4-95dc-4eb3-b8c6-cd4d140ee2ba	aba1784c-5873-4634-a6c8-ab489aee0354	3de5a022-11b4-414d-92b0-9157e56abd52	abertura	Chamado aberto pelo colaborador via Portal Sistech	\N	aberto	2026-10-26 08:31:24.611763-03
ace03b30-3eff-4746-87b7-93f6b3ea0432	aba1784c-5873-4634-a6c8-ab489aee0354	e1eaa64d-b091-414e-ac53-f442f7170db3	atribuicao	Chamado assumido pelo técnico Carlos Mendes	aberto	em_atendimento	2026-10-26 08:31:24.611763-03
4e273b33-d170-463c-9821-b26fb6332f40	6e13563d-c92c-47c9-b223-be1bb7eba630	3de5a022-11b4-414d-92b0-9157e56abd52	abertura	Chamado aberto pelo colaborador	\N	aberto	2026-10-26 08:38:50.832753-03
30642967-3c4b-4ca3-8937-ddbb020bd119	253ec3f6-98c6-4bfe-9c62-f65d8e7d2b59	3de5a022-11b4-414d-92b0-9157e56abd52	abertura	Chamado aberto pelo colaborador	\N	aberto	2026-11-03 09:17:29.888733-03
\.


--
-- Data for Name: mensagens_chamados; Type: TABLE DATA; Schema: public; Owner: mp_app
--

COPY public.mensagens_chamados (id, chamado_id, autor_id, conteudo, tipo, eh_nota_interna, lida, created_at) FROM stdin;
642f4bcf-7c52-478c-8518-d26131bb15c9	aba1784c-5873-4634-a6c8-ab489aee0354	3de5a022-11b4-414d-92b0-9157e56abd52	A impressora não está funcionando.	texto	f	t	2026-10-26 08:31:24.605456-03
5a866cb9-4fc5-4c1c-a61d-88ae240687af	aba1784c-5873-4634-a6c8-ab489aee0354	e1eaa64d-b091-414e-ac53-f442f7170db3	Bom dia! Você consegue verificar se aparece alguma luz vermelha?	texto	f	t	2026-10-26 08:31:24.608812-03
3912b28e-242c-4c7a-aa1b-c45fa4c4d860	aba1784c-5873-4634-a6c8-ab489aee0354	3de5a022-11b4-414d-92b0-9157e56abd52	Sim, a luz vermelha está piscando.	texto	f	t	2026-10-26 08:31:24.609624-03
cdd82a15-0cd4-46f4-9c47-ef461b9fca9d	aba1784c-5873-4634-a6c8-ab489aee0354	e1eaa64d-b091-414e-ac53-f442f7170db3	Obrigado. Vou verificar o equipamento.	texto	f	t	2026-10-26 08:31:24.610329-03
1a2846d8-163d-4075-a90b-9401332319db	aba1784c-5873-4634-a6c8-ab489aee0354	e1eaa64d-b091-414e-ac53-f442f7170db3	Nota interna: Testar reposição do rolete e recalibração do sensor de mídia no local.	texto	t	t	2026-10-26 08:31:24.61101-03
81d0a650-8269-41bd-9884-6d42fe0cf225	1df10e8e-fb11-447a-9be4-d3a085bb701a	3de5a022-11b4-414d-92b0-9157e56abd52	Chamado aberto. Aguardando triagem da equipe de TI.	sistema	f	t	2026-10-26 08:31:24.61555-03
b2d7096e-0147-4877-8dc7-69ba514bd840	6e13563d-c92c-47c9-b223-be1bb7eba630	3de5a022-11b4-414d-92b0-9157e56abd52	teste	texto	f	t	2026-10-26 08:38:50.835406-03
a2c9327e-7695-4415-9bdc-be2768b497cd	aba1784c-5873-4634-a6c8-ab489aee0354	e1eaa64d-b091-414e-ac53-f442f7170db3	aguardo seu retorno	texto	f	f	2026-10-28 07:29:05.37279-03
5a642834-00cf-47cf-ace7-35a96c58f615	253ec3f6-98c6-4bfe-9c62-f65d8e7d2b59	3de5a022-11b4-414d-92b0-9157e56abd52	teste	texto	f	t	2026-11-03 09:17:29.89144-03
\.


--
-- Data for Name: notificacoes; Type: TABLE DATA; Schema: public; Owner: mp_app
--

COPY public.notificacoes (id, usuario_id, chamado_id, titulo, mensagem, tipo, lida, link, created_at) FROM stdin;
41298e22-500a-463f-bced-8e4a9eeefc5e	bb70d913-9e9e-48a1-b07b-a744998f601a	6e13563d-c92c-47c9-b223-be1bb7eba630	Novo chamado aberto	Chamado SC-202610-1000 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/6e13563d-c92c-47c9-b223-be1bb7eba630	2026-10-26 08:38:50.837418-03
b7991ffb-4148-49ef-a9e9-818619ddfe1b	0778a025-2b8a-4276-a036-b2b176e76e24	6e13563d-c92c-47c9-b223-be1bb7eba630	Novo chamado aberto	Chamado SC-202610-1000 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/6e13563d-c92c-47c9-b223-be1bb7eba630	2026-10-26 08:38:50.837418-03
d3638885-e591-4275-8302-b8727a772ee6	e1eaa64d-b091-414e-ac53-f442f7170db3	6e13563d-c92c-47c9-b223-be1bb7eba630	Novo chamado aberto	Chamado SC-202610-1000 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/6e13563d-c92c-47c9-b223-be1bb7eba630	2026-10-26 08:38:50.837418-03
5f1079f2-47fe-43ed-85fd-cab6a5d410c8	6873de4f-bb32-49d7-a9d2-f9cdbb004028	6e13563d-c92c-47c9-b223-be1bb7eba630	Novo chamado aberto	Chamado SC-202610-1000 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/6e13563d-c92c-47c9-b223-be1bb7eba630	2026-10-26 08:38:50.837418-03
ccd97ef6-c184-4dc4-88ab-8549ab15fb80	fb735ad6-9795-498a-82b9-7d31d5da13d8	6e13563d-c92c-47c9-b223-be1bb7eba630	Novo chamado aberto	Chamado SC-202610-1000 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/6e13563d-c92c-47c9-b223-be1bb7eba630	2026-10-26 08:38:50.837418-03
26907b12-70e5-4ed9-92dd-82525945981c	3de5a022-11b4-414d-92b0-9157e56abd52	aba1784c-5873-4634-a6c8-ab489aee0354	Nova mensagem no seu chamado	Maicon Spitzer enviou uma resposta no chamado SC-202610-1001	mensagem_recebida	f	/collaborator/tickets/aba1784c-5873-4634-a6c8-ab489aee0354	2026-10-28 07:29:05.376479-03
ff8d0f59-7dff-4419-abeb-f85d2eb1d225	e1eaa64d-b091-414e-ac53-f442f7170db3	253ec3f6-98c6-4bfe-9c62-f65d8e7d2b59	Novo chamado aberto	Chamado SC-202611-1003 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/253ec3f6-98c6-4bfe-9c62-f65d8e7d2b59	2026-11-03 09:17:29.896109-03
e177b010-2ec8-45a9-a23a-12d754cc074b	6873de4f-bb32-49d7-a9d2-f9cdbb004028	253ec3f6-98c6-4bfe-9c62-f65d8e7d2b59	Novo chamado aberto	Chamado SC-202611-1003 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/253ec3f6-98c6-4bfe-9c62-f65d8e7d2b59	2026-11-03 09:17:29.896109-03
b0fbad59-2d00-49d1-b525-8b93d67babe7	fb735ad6-9795-498a-82b9-7d31d5da13d8	253ec3f6-98c6-4bfe-9c62-f65d8e7d2b59	Novo chamado aberto	Chamado SC-202611-1003 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/253ec3f6-98c6-4bfe-9c62-f65d8e7d2b59	2026-11-03 09:17:29.896109-03
cc75d77f-f014-44ee-b54d-6db9fd2bc7b8	0778a025-2b8a-4276-a036-b2b176e76e24	253ec3f6-98c6-4bfe-9c62-f65d8e7d2b59	Novo chamado aberto	Chamado SC-202611-1003 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/253ec3f6-98c6-4bfe-9c62-f65d8e7d2b59	2026-11-03 09:17:29.896109-03
982ed1d4-d08f-4d6b-b691-88e03735bf1e	bb70d913-9e9e-48a1-b07b-a744998f601a	253ec3f6-98c6-4bfe-9c62-f65d8e7d2b59	Novo chamado aberto	Chamado SC-202611-1003 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/253ec3f6-98c6-4bfe-9c62-f65d8e7d2b59	2026-11-03 09:17:29.896109-03
\.


--
-- Data for Name: perfis; Type: TABLE DATA; Schema: public; Owner: mp_app
--

COPY public.perfis (id, codigo, nome, descricao, permissoes, created_at) FROM stdin;
221860de-9ca6-4b33-abfc-21215480c61b	master	Administrador Master	Acesso total, gestão de técnicos, setores, categorias, configurações e auditoria	["*"]	2026-10-26 08:31:24.403725-03
514da07c-6a7f-49cd-a222-b75f0f7cb62a	gestor	Gestor de Atendimento	Visualiza setores autorizados, distribui chamados, produtividade e relatórios	["tickets:view", "tickets:assign", "reports:view", "dashboard:view"]	2026-10-26 08:31:24.411504-03
384a9efb-4181-4949-b5e7-ada7d10d85d5	tecnico	Técnico de Suporte	Atende chamados, envia mensagens, solicita informações, resolve e transfere chamados	["tickets:view", "tickets:handle", "chat:reply", "chat:internal_notes"]	2026-10-26 08:31:24.413172-03
5b0b9e46-1490-4b1f-955d-2f96a6e62418	colaborador	Colaborador	Abre chamados, acompanha andamento, interage via chat e avalia atendimento	["tickets:create", "tickets:own_view", "chat:reply", "feedback:rate"]	2026-10-26 08:31:24.413893-03
\.


--
-- Data for Name: respostas_formulario; Type: TABLE DATA; Schema: public; Owner: mp_app
--

COPY public.respostas_formulario (id, chamado_id, dados, colaboradores_acesso, created_at) FROM stdin;
607fba50-5ca2-44b4-86dd-0bed41b5e073	aba1784c-5873-4634-a6c8-ab489aee0354	{"tipo_equipamento": "Impressora Laser / Térmica", "localizacao_exata": "Bancada central de admissão do Bloco Cirúrgico", "identificacao_equipamento": "Zebra GK420t - Posto 01"}	[]	2026-10-26 08:31:24.602729-03
d7cf2c5e-5a2f-4e5a-a687-1b45c18356d6	6e13563d-c92c-47c9-b223-be1bb7eba630	{"mensagem_erro": "pep", "sistema_problema": "SISHOS / PEP"}	[]	2026-10-26 08:38:50.830291-03
945579be-063e-489a-af83-f64695b13f30	253ec3f6-98c6-4bfe-9c62-f65d8e7d2b59	{"sistema_problema": "SISHOS / PEP"}	[]	2026-11-03 09:17:29.884301-03
\.


--
-- Data for Name: setores; Type: TABLE DATA; Schema: public; Owner: mp_app
--

COPY public.setores (id, nome, sigla, eh_setor_atendimento, ativo, created_at, updated_at) FROM stdin;
03acb1b0-6362-4cb1-8852-dd15af922fa2	Tecnologia da Informação	TI	t	t	2026-10-26 08:31:24.414565-03	2026-10-26 08:31:24.414565-03
95922cde-a836-4db2-af99-bf8872c5ab37	Bloco Cirúrgico	BLOCO_CIRURGICO	f	t	2026-10-26 08:31:24.418479-03	2026-10-26 08:31:24.418479-03
15ac3eea-1074-48c1-b265-6a3753eed76f	Almoxarifado	ALMOX	f	t	2026-10-26 08:31:24.417878-03	2026-10-26 10:49:54.556283-03
e717dfb5-3c63-436a-b5de-d261aeae70d5	Engenharia Clínica	ENG_CLINICA	f	t	2026-10-26 08:31:24.417232-03	2026-10-26 10:50:09.04887-03
8c5ce863-2714-4191-9de4-456a30ec1df4	Manutenção	MANUTENCAO	t	t	2026-10-26 08:31:24.416518-03	2026-10-26 10:50:15.980708-03
06e91448-3c26-4539-8daf-5f81cc1b67f7	UCTI	UCTI	f	t	2026-10-26 08:31:24.419147-03	2026-10-26 10:50:30.366549-03
ea8aeac7-71f5-461e-b58d-6cbc361d8809	Internação convenios	INTERNACAO CONV	f	t	2026-10-26 08:31:24.419719-03	2026-10-26 10:51:00.05564-03
80556ff0-4871-457b-b3c0-67b66857582b	Farmácia	FARMACIA	f	t	2026-10-26 08:31:24.420641-03	2026-10-26 10:51:06.394305-03
e9c1a750-894d-4cfc-abb4-d50a6e427ca4	Gestão de Pessoas	GESTAO DE PESSOAS	f	t	2026-10-26 08:31:24.420169-03	2026-10-26 10:51:23.828372-03
96e641c0-36e9-434b-b1d2-6c0382931b7c	Tecnologia da Informação	TI	t	t	2026-10-26 10:55:43.400924-03	2026-10-26 10:55:43.400924-03
02bfcbc6-7d1f-4120-af0a-1ff85a0fab00	Manutenção Predial	MANUTENCAO	t	t	2026-10-26 10:55:43.402043-03	2026-10-26 10:55:43.402043-03
d4f9a700-91f7-40b5-ada6-c218794c9250	Engenharia Clínica	ENG_CLINICA	t	t	2026-10-26 10:55:43.402703-03	2026-10-26 10:55:43.402703-03
11180b37-5012-44df-8c56-9b2865a36b85	Patrimônio	PATRIMONIO	t	t	2026-10-26 10:55:43.403397-03	2026-10-26 10:55:43.403397-03
a79a0063-8638-4f9c-bb05-96a79548fa13	Bloco Cirúrgico	BLOCO_CIRURGICO	f	t	2026-10-26 10:55:43.404048-03	2026-10-26 10:55:43.404048-03
f9cf7e3f-1737-425a-8c57-eabf1232cd78	Posto de Enfermagem 3º Andar	ENFERMAGEM_3	f	t	2026-10-26 10:55:43.40483-03	2026-10-26 10:55:43.40483-03
8c3fe7f0-9272-442e-a863-97d6559de91b	Recepção Central	RECEPCAO	f	t	2026-10-26 10:55:43.405439-03	2026-10-26 10:55:43.405439-03
c0bcc1fb-ef12-4dd7-8586-768ec5a693b5	Recursos Humanos	RH	f	t	2026-10-26 10:55:43.406037-03	2026-10-26 10:55:43.406037-03
85be4ca8-4f3a-4af0-819e-7a6a61b55ed7	Farmácia Hospitalar	FARMACIA	f	t	2026-10-26 10:55:43.407377-03	2026-10-26 10:55:43.407377-03
\.


--
-- Data for Name: usuarios; Type: TABLE DATA; Schema: public; Owner: mp_app
--

COPY public.usuarios (id, nome, re, login, email, senha_hash, perfil_id, setor_id, ativo, pode_atender, cargo, telefone_ramal, avatar_url, created_at, updated_at) FROM stdin;
3de5a022-11b4-414d-92b0-9157e56abd52	Marina Santos	00010	marina.santos	marina.santos@santacasadepelotas.com.br	$2a$10$tJSftPPDL.h4AxusLdraZuG2iQY0Cyfuz6.Y3X4FHB7xnrX/BGQ6i	5b0b9e46-1490-4b1f-955d-2f96a6e62418	95922cde-a836-4db2-af99-bf8872c5ab37	t	f	Enfermeira Assistencial Chefe	\N	\N	2026-10-26 08:31:24.56745-03	2026-10-26 08:31:24.56745-03
e1eaa64d-b091-414e-ac53-f442f7170db3	Maicon Spitzer	10974	maiconspitzer	carlos.mendes@santacasadepelotas.com.br	$2a$10$tJSftPPDL.h4AxusLdraZuG2iQY0Cyfuz6.Y3X4FHB7xnrX/BGQ6i	384a9efb-4181-4949-b5e7-ada7d10d85d5	03acb1b0-6362-4cb1-8852-dd15af922fa2	t	t	Analista TI	\N	\N	2026-10-26 08:31:24.562418-03	2026-10-26 10:52:14.667763-03
6873de4f-bb32-49d7-a9d2-f9cdbb004028	Rafael Pereira	00004	rafael	lucas.ferreira@santacasadepelotas.com.br	$2a$10$tJSftPPDL.h4AxusLdraZuG2iQY0Cyfuz6.Y3X4FHB7xnrX/BGQ6i	384a9efb-4181-4949-b5e7-ada7d10d85d5	03acb1b0-6362-4cb1-8852-dd15af922fa2	t	t	Técnico de Redes e Infraestrutura	\N	\N	2026-10-26 08:31:24.564152-03	2026-10-26 10:52:38.27679-03
fb735ad6-9795-498a-82b9-7d31d5da13d8	Cristian Almeirda	00005	cristian	fernanda.alves@santacasadepelotas.com.br	$2a$10$tJSftPPDL.h4AxusLdraZuG2iQY0Cyfuz6.Y3X4FHB7xnrX/BGQ6i	384a9efb-4181-4949-b5e7-ada7d10d85d5	03acb1b0-6362-4cb1-8852-dd15af922fa2	t	t	Analista de Redes	\N	\N	2026-10-26 08:31:24.565809-03	2026-10-26 10:53:05.402353-03
0778a025-2b8a-4276-a036-b2b176e76e24	Gabriel Lang	00002	gabriel	gestor.ti@santacasadepelotas.com.br	$2a$10$tJSftPPDL.h4AxusLdraZuG2iQY0Cyfuz6.Y3X4FHB7xnrX/BGQ6i	514da07c-6a7f-49cd-a222-b75f0f7cb62a	03acb1b0-6362-4cb1-8852-dd15af922fa2	t	t	Gerente de T.I	\N	\N	2026-10-26 08:31:24.559922-03	2026-10-26 10:53:40.966598-03
bb70d913-9e9e-48a1-b07b-a744998f601a	Administrador Master	00001	master.admin	master@santacasadepelotas.com.br	$2a$10$Og/dYQYuuGSx/1/lnnUXK..3NZcgG/yFJQqbwAaCu0awLuGMj18EK	221860de-9ca6-4b33-abfc-21215480c61b	96e641c0-36e9-434b-b1d2-6c0382931b7c	t	t	Coordenador Geral de Sistemas	\N	\N	2026-10-26 08:31:24.549706-03	2026-10-26 08:31:24.549706-03
\.


--
-- Data for Name: usuarios_equipes; Type: TABLE DATA; Schema: public; Owner: mp_app
--

COPY public.usuarios_equipes (id, usuario_id, equipe_id, created_at) FROM stdin;
00c0831a-b22a-4a78-a0a3-1efe60b829b0	bb70d913-9e9e-48a1-b07b-a744998f601a	6b69b5e5-c3db-4340-8feb-ddd5673ea1b7	2026-10-26 08:31:24.555976-03
aa2fc427-f637-448c-b65c-969824a18958	0778a025-2b8a-4276-a036-b2b176e76e24	6b69b5e5-c3db-4340-8feb-ddd5673ea1b7	2026-10-26 08:31:24.5617-03
b831db3c-2722-40bc-91c7-2a4698914f47	e1eaa64d-b091-414e-ac53-f442f7170db3	6b69b5e5-c3db-4340-8feb-ddd5673ea1b7	2026-10-26 08:31:24.563381-03
223bbf84-e5dc-4b92-976c-e39b498d5c9d	6873de4f-bb32-49d7-a9d2-f9cdbb004028	6b69b5e5-c3db-4340-8feb-ddd5673ea1b7	2026-10-26 08:31:24.564979-03
e029565f-ee69-4231-8a34-60a7ceb41530	fb735ad6-9795-498a-82b9-7d31d5da13d8	6b69b5e5-c3db-4340-8feb-ddd5673ea1b7	2026-10-26 08:31:24.566704-03
60453786-40a9-4b26-a4f3-a9b3f2ee29d3	bb70d913-9e9e-48a1-b07b-a744998f601a	8e6155a9-dd7d-4a69-8a4c-a75776128468	2026-10-26 10:55:43.530698-03
\.


--
-- Name: seq_chamados_protocolo; Type: SEQUENCE SET; Schema: public; Owner: mp_app
--

SELECT pg_catalog.setval('public.seq_chamados_protocolo', 1003, true);


--
-- Name: anexos anexos_pkey; Type: CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.anexos
    ADD CONSTRAINT anexos_pkey PRIMARY KEY (id);


--
-- Name: atribuicoes_chamados atribuicoes_chamados_pkey; Type: CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.atribuicoes_chamados
    ADD CONSTRAINT atribuicoes_chamados_pkey PRIMARY KEY (id);


--
-- Name: auditoria auditoria_pkey; Type: CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.auditoria
    ADD CONSTRAINT auditoria_pkey PRIMARY KEY (id);


--
-- Name: avaliacoes avaliacoes_chamado_id_key; Type: CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.avaliacoes
    ADD CONSTRAINT avaliacoes_chamado_id_key UNIQUE (chamado_id);


--
-- Name: avaliacoes avaliacoes_pkey; Type: CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.avaliacoes
    ADD CONSTRAINT avaliacoes_pkey PRIMARY KEY (id);


--
-- Name: base_conhecimento base_conhecimento_pkey; Type: CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.base_conhecimento
    ADD CONSTRAINT base_conhecimento_pkey PRIMARY KEY (id);


--
-- Name: campos_formulario campos_formulario_pkey; Type: CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.campos_formulario
    ADD CONSTRAINT campos_formulario_pkey PRIMARY KEY (id);


--
-- Name: categorias categorias_pkey; Type: CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.categorias
    ADD CONSTRAINT categorias_pkey PRIMARY KEY (id);


--
-- Name: categorias categorias_slug_key; Type: CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.categorias
    ADD CONSTRAINT categorias_slug_key UNIQUE (slug);


--
-- Name: chamados chamados_pkey; Type: CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.chamados
    ADD CONSTRAINT chamados_pkey PRIMARY KEY (id);


--
-- Name: chamados chamados_protocolo_key; Type: CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.chamados
    ADD CONSTRAINT chamados_protocolo_key UNIQUE (protocolo);


--
-- Name: configuracoes configuracoes_chave_key; Type: CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.configuracoes
    ADD CONSTRAINT configuracoes_chave_key UNIQUE (chave);


--
-- Name: configuracoes configuracoes_pkey; Type: CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.configuracoes
    ADD CONSTRAINT configuracoes_pkey PRIMARY KEY (id);


--
-- Name: equipes_atendimento equipes_atendimento_pkey; Type: CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.equipes_atendimento
    ADD CONSTRAINT equipes_atendimento_pkey PRIMARY KEY (id);


--
-- Name: formularios formularios_pkey; Type: CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.formularios
    ADD CONSTRAINT formularios_pkey PRIMARY KEY (id);


--
-- Name: historico_chamados historico_chamados_pkey; Type: CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.historico_chamados
    ADD CONSTRAINT historico_chamados_pkey PRIMARY KEY (id);


--
-- Name: mensagens_chamados mensagens_chamados_pkey; Type: CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.mensagens_chamados
    ADD CONSTRAINT mensagens_chamados_pkey PRIMARY KEY (id);


--
-- Name: notificacoes notificacoes_pkey; Type: CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.notificacoes
    ADD CONSTRAINT notificacoes_pkey PRIMARY KEY (id);


--
-- Name: perfis perfis_codigo_key; Type: CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.perfis
    ADD CONSTRAINT perfis_codigo_key UNIQUE (codigo);


--
-- Name: perfis perfis_pkey; Type: CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.perfis
    ADD CONSTRAINT perfis_pkey PRIMARY KEY (id);


--
-- Name: respostas_formulario respostas_formulario_pkey; Type: CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.respostas_formulario
    ADD CONSTRAINT respostas_formulario_pkey PRIMARY KEY (id);


--
-- Name: setores setores_pkey; Type: CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.setores
    ADD CONSTRAINT setores_pkey PRIMARY KEY (id);


--
-- Name: usuarios_equipes usuarios_equipes_pkey; Type: CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.usuarios_equipes
    ADD CONSTRAINT usuarios_equipes_pkey PRIMARY KEY (id);


--
-- Name: usuarios_equipes usuarios_equipes_usuario_id_equipe_id_key; Type: CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.usuarios_equipes
    ADD CONSTRAINT usuarios_equipes_usuario_id_equipe_id_key UNIQUE (usuario_id, equipe_id);


--
-- Name: usuarios usuarios_login_key; Type: CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.usuarios
    ADD CONSTRAINT usuarios_login_key UNIQUE (login);


--
-- Name: usuarios usuarios_pkey; Type: CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.usuarios
    ADD CONSTRAINT usuarios_pkey PRIMARY KEY (id);


--
-- Name: usuarios usuarios_re_key; Type: CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.usuarios
    ADD CONSTRAINT usuarios_re_key UNIQUE (re);


--
-- Name: idx_atribuicoes_chamado; Type: INDEX; Schema: public; Owner: mp_app
--

CREATE INDEX idx_atribuicoes_chamado ON public.atribuicoes_chamados USING btree (chamado_id);


--
-- Name: idx_auditoria_entidade; Type: INDEX; Schema: public; Owner: mp_app
--

CREATE INDEX idx_auditoria_entidade ON public.auditoria USING btree (entidade);


--
-- Name: idx_auditoria_usuario; Type: INDEX; Schema: public; Owner: mp_app
--

CREATE INDEX idx_auditoria_usuario ON public.auditoria USING btree (usuario_id);


--
-- Name: idx_chamados_protocolo; Type: INDEX; Schema: public; Owner: mp_app
--

CREATE INDEX idx_chamados_protocolo ON public.chamados USING btree (protocolo);


--
-- Name: idx_chamados_setor_atend; Type: INDEX; Schema: public; Owner: mp_app
--

CREATE INDEX idx_chamados_setor_atend ON public.chamados USING btree (setor_atendimento_id);


--
-- Name: idx_chamados_solicitante; Type: INDEX; Schema: public; Owner: mp_app
--

CREATE INDEX idx_chamados_solicitante ON public.chamados USING btree (solicitante_id);


--
-- Name: idx_chamados_status; Type: INDEX; Schema: public; Owner: mp_app
--

CREATE INDEX idx_chamados_status ON public.chamados USING btree (status);


--
-- Name: idx_chamados_tecnico; Type: INDEX; Schema: public; Owner: mp_app
--

CREATE INDEX idx_chamados_tecnico ON public.chamados USING btree (tecnico_id);


--
-- Name: idx_historico_chamado; Type: INDEX; Schema: public; Owner: mp_app
--

CREATE INDEX idx_historico_chamado ON public.historico_chamados USING btree (chamado_id);


--
-- Name: idx_mensagens_chamado; Type: INDEX; Schema: public; Owner: mp_app
--

CREATE INDEX idx_mensagens_chamado ON public.mensagens_chamados USING btree (chamado_id);


--
-- Name: idx_mensagens_eh_nota; Type: INDEX; Schema: public; Owner: mp_app
--

CREATE INDEX idx_mensagens_eh_nota ON public.mensagens_chamados USING btree (eh_nota_interna);


--
-- Name: idx_notificacoes_lida; Type: INDEX; Schema: public; Owner: mp_app
--

CREATE INDEX idx_notificacoes_lida ON public.notificacoes USING btree (lida);


--
-- Name: idx_notificacoes_usuario; Type: INDEX; Schema: public; Owner: mp_app
--

CREATE INDEX idx_notificacoes_usuario ON public.notificacoes USING btree (usuario_id);


--
-- Name: idx_respostas_chamado; Type: INDEX; Schema: public; Owner: mp_app
--

CREATE INDEX idx_respostas_chamado ON public.respostas_formulario USING btree (chamado_id);


--
-- Name: idx_usuarios_login; Type: INDEX; Schema: public; Owner: mp_app
--

CREATE INDEX idx_usuarios_login ON public.usuarios USING btree (login);


--
-- Name: idx_usuarios_perfil; Type: INDEX; Schema: public; Owner: mp_app
--

CREATE INDEX idx_usuarios_perfil ON public.usuarios USING btree (perfil_id);


--
-- Name: idx_usuarios_re; Type: INDEX; Schema: public; Owner: mp_app
--

CREATE INDEX idx_usuarios_re ON public.usuarios USING btree (re);


--
-- Name: anexos anexos_chamado_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.anexos
    ADD CONSTRAINT anexos_chamado_id_fkey FOREIGN KEY (chamado_id) REFERENCES public.chamados(id) ON DELETE CASCADE;


--
-- Name: anexos anexos_enviado_por_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.anexos
    ADD CONSTRAINT anexos_enviado_por_id_fkey FOREIGN KEY (enviado_por_id) REFERENCES public.usuarios(id) ON DELETE SET NULL;


--
-- Name: anexos anexos_mensagem_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.anexos
    ADD CONSTRAINT anexos_mensagem_id_fkey FOREIGN KEY (mensagem_id) REFERENCES public.mensagens_chamados(id) ON DELETE CASCADE;


--
-- Name: atribuicoes_chamados atribuicoes_chamados_atribuido_por_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.atribuicoes_chamados
    ADD CONSTRAINT atribuicoes_chamados_atribuido_por_id_fkey FOREIGN KEY (atribuido_por_id) REFERENCES public.usuarios(id) ON DELETE RESTRICT;


--
-- Name: atribuicoes_chamados atribuicoes_chamados_chamado_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.atribuicoes_chamados
    ADD CONSTRAINT atribuicoes_chamados_chamado_id_fkey FOREIGN KEY (chamado_id) REFERENCES public.chamados(id) ON DELETE CASCADE;


--
-- Name: atribuicoes_chamados atribuicoes_chamados_tecnico_anterior_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.atribuicoes_chamados
    ADD CONSTRAINT atribuicoes_chamados_tecnico_anterior_id_fkey FOREIGN KEY (tecnico_anterior_id) REFERENCES public.usuarios(id) ON DELETE SET NULL;


--
-- Name: atribuicoes_chamados atribuicoes_chamados_tecnico_novo_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.atribuicoes_chamados
    ADD CONSTRAINT atribuicoes_chamados_tecnico_novo_id_fkey FOREIGN KEY (tecnico_novo_id) REFERENCES public.usuarios(id) ON DELETE SET NULL;


--
-- Name: auditoria auditoria_usuario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.auditoria
    ADD CONSTRAINT auditoria_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES public.usuarios(id) ON DELETE SET NULL;


--
-- Name: avaliacoes avaliacoes_chamado_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.avaliacoes
    ADD CONSTRAINT avaliacoes_chamado_id_fkey FOREIGN KEY (chamado_id) REFERENCES public.chamados(id) ON DELETE CASCADE;


--
-- Name: avaliacoes avaliacoes_usuario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.avaliacoes
    ADD CONSTRAINT avaliacoes_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES public.usuarios(id) ON DELETE RESTRICT;


--
-- Name: base_conhecimento base_conhecimento_categoria_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.base_conhecimento
    ADD CONSTRAINT base_conhecimento_categoria_id_fkey FOREIGN KEY (categoria_id) REFERENCES public.categorias(id) ON DELETE SET NULL;


--
-- Name: base_conhecimento base_conhecimento_criado_por_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.base_conhecimento
    ADD CONSTRAINT base_conhecimento_criado_por_id_fkey FOREIGN KEY (criado_por_id) REFERENCES public.usuarios(id) ON DELETE SET NULL;


--
-- Name: campos_formulario campos_formulario_formulario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.campos_formulario
    ADD CONSTRAINT campos_formulario_formulario_id_fkey FOREIGN KEY (formulario_id) REFERENCES public.formularios(id) ON DELETE CASCADE;


--
-- Name: categorias categorias_setor_responsavel_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.categorias
    ADD CONSTRAINT categorias_setor_responsavel_id_fkey FOREIGN KEY (setor_responsavel_id) REFERENCES public.setores(id) ON DELETE SET NULL;


--
-- Name: chamados chamados_categoria_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.chamados
    ADD CONSTRAINT chamados_categoria_id_fkey FOREIGN KEY (categoria_id) REFERENCES public.categorias(id) ON DELETE RESTRICT;


--
-- Name: chamados chamados_setor_atendimento_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.chamados
    ADD CONSTRAINT chamados_setor_atendimento_id_fkey FOREIGN KEY (setor_atendimento_id) REFERENCES public.setores(id) ON DELETE SET NULL;


--
-- Name: chamados chamados_setor_solicitante_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.chamados
    ADD CONSTRAINT chamados_setor_solicitante_id_fkey FOREIGN KEY (setor_solicitante_id) REFERENCES public.setores(id) ON DELETE SET NULL;


--
-- Name: chamados chamados_solicitante_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.chamados
    ADD CONSTRAINT chamados_solicitante_id_fkey FOREIGN KEY (solicitante_id) REFERENCES public.usuarios(id) ON DELETE RESTRICT;


--
-- Name: chamados chamados_tecnico_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.chamados
    ADD CONSTRAINT chamados_tecnico_id_fkey FOREIGN KEY (tecnico_id) REFERENCES public.usuarios(id) ON DELETE SET NULL;


--
-- Name: equipes_atendimento equipes_atendimento_setor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.equipes_atendimento
    ADD CONSTRAINT equipes_atendimento_setor_id_fkey FOREIGN KEY (setor_id) REFERENCES public.setores(id) ON DELETE CASCADE;


--
-- Name: formularios formularios_categoria_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.formularios
    ADD CONSTRAINT formularios_categoria_id_fkey FOREIGN KEY (categoria_id) REFERENCES public.categorias(id) ON DELETE CASCADE;


--
-- Name: historico_chamados historico_chamados_chamado_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.historico_chamados
    ADD CONSTRAINT historico_chamados_chamado_id_fkey FOREIGN KEY (chamado_id) REFERENCES public.chamados(id) ON DELETE CASCADE;


--
-- Name: historico_chamados historico_chamados_usuario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.historico_chamados
    ADD CONSTRAINT historico_chamados_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES public.usuarios(id) ON DELETE SET NULL;


--
-- Name: mensagens_chamados mensagens_chamados_autor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.mensagens_chamados
    ADD CONSTRAINT mensagens_chamados_autor_id_fkey FOREIGN KEY (autor_id) REFERENCES public.usuarios(id) ON DELETE RESTRICT;


--
-- Name: mensagens_chamados mensagens_chamados_chamado_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.mensagens_chamados
    ADD CONSTRAINT mensagens_chamados_chamado_id_fkey FOREIGN KEY (chamado_id) REFERENCES public.chamados(id) ON DELETE CASCADE;


--
-- Name: notificacoes notificacoes_chamado_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.notificacoes
    ADD CONSTRAINT notificacoes_chamado_id_fkey FOREIGN KEY (chamado_id) REFERENCES public.chamados(id) ON DELETE CASCADE;


--
-- Name: notificacoes notificacoes_usuario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.notificacoes
    ADD CONSTRAINT notificacoes_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES public.usuarios(id) ON DELETE CASCADE;


--
-- Name: respostas_formulario respostas_formulario_chamado_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.respostas_formulario
    ADD CONSTRAINT respostas_formulario_chamado_id_fkey FOREIGN KEY (chamado_id) REFERENCES public.chamados(id) ON DELETE CASCADE;


--
-- Name: usuarios_equipes usuarios_equipes_equipe_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.usuarios_equipes
    ADD CONSTRAINT usuarios_equipes_equipe_id_fkey FOREIGN KEY (equipe_id) REFERENCES public.equipes_atendimento(id) ON DELETE CASCADE;


--
-- Name: usuarios_equipes usuarios_equipes_usuario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.usuarios_equipes
    ADD CONSTRAINT usuarios_equipes_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES public.usuarios(id) ON DELETE CASCADE;


--
-- Name: usuarios usuarios_perfil_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.usuarios
    ADD CONSTRAINT usuarios_perfil_id_fkey FOREIGN KEY (perfil_id) REFERENCES public.perfis(id) ON DELETE RESTRICT;


--
-- Name: usuarios usuarios_setor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.usuarios
    ADD CONSTRAINT usuarios_setor_id_fkey FOREIGN KEY (setor_id) REFERENCES public.setores(id) ON DELETE SET NULL;


--
-- Name: SCHEMA public; Type: ACL; Schema: -; Owner: pg_database_owner
--

GRANT ALL ON SCHEMA public TO mp_app;


--
-- PostgreSQL database dump complete
--

\unrestrict cedda9Wh0IehJmAyVsAXJwTULlQ2RiKycwTGlGsPj3BK7fCBIW09TLsUuYWReGF

