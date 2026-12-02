--
-- PostgreSQL database dump
--

\restrict JZUjb8F489yOZtlyPhMxIjTc6QoHzyL65FW2hbaCyaIFsD2q0dkCEuvsXJZhvBj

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
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    grupo_atendimento_id uuid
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
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    grupo_atendimento_id uuid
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
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    slug character varying(50),
    gestor_id uuid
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
-- Name: historico_importacoes_ramais; Type: TABLE; Schema: public; Owner: mp_app
--

CREATE TABLE public.historico_importacoes_ramais (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    nome_arquivo character varying(255) NOT NULL,
    tamanho_bytes integer,
    total_registros integer NOT NULL,
    novos integer DEFAULT 0,
    alterados integer DEFAULT 0,
    removidos integer DEFAULT 0,
    usuario_id uuid,
    dados_diff jsonb,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.historico_importacoes_ramais OWNER TO mp_app;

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
-- Name: opcoes_campo_formulario; Type: TABLE; Schema: public; Owner: mp_app
--

CREATE TABLE public.opcoes_campo_formulario (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    campo_id uuid NOT NULL,
    nome character varying(150) NOT NULL,
    ordem integer DEFAULT 0,
    ativo boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.opcoes_campo_formulario OWNER TO mp_app;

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
-- Name: ramais_internos; Type: TABLE; Schema: public; Owner: mp_app
--

CREATE TABLE public.ramais_internos (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    setor character varying(255) NOT NULL,
    descricao character varying(255),
    ramal character varying(50) NOT NULL,
    observacoes text,
    pagina_origem integer DEFAULT 1,
    ativo boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.ramais_internos OWNER TO mp_app;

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
    sigla character varying(50),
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
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    trocar_senha boolean DEFAULT false
);


ALTER TABLE public.usuarios OWNER TO mp_app;

--
-- Name: usuarios_equipes; Type: TABLE; Schema: public; Owner: mp_app
--

CREATE TABLE public.usuarios_equipes (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    usuario_id uuid NOT NULL,
    equipe_id uuid NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    papel character varying(30) DEFAULT 'atendente'::character varying,
    ativo boolean DEFAULT true
);


ALTER TABLE public.usuarios_equipes OWNER TO mp_app;

--
-- Data for Name: anexos; Type: TABLE DATA; Schema: public; Owner: mp_app
--

COPY public.anexos (id, chamado_id, mensagem_id, nome_original, nome_arquivo, caminho, mime_type, tamanho_bytes, enviado_por_id, created_at) FROM stdin;
655dc9a5-9a46-4de2-82ae-3f22220cbe1e	94086899-2589-4d30-8de5-cba01cb748d6	\N	modelo_placa.png	anexo_1793802659388-cb080243651d039d.png	uploads\\attachments\\anexo_1793802659388-cb080243651d039d.png	image/png	67	3de5a022-11b4-414d-92b0-9157e56abd52	2026-11-04 11:30:59.393854-03
7c8d2030-fd42-4900-a12f-c684e156bf49	c114a70b-f0cd-4fcd-90ab-0bda39839390	\N	referencia_1.png	anexo_1793802659408-8ec1f127df8f87c2.png	uploads\\attachments\\anexo_1793802659408-8ec1f127df8f87c2.png	image/png	67	3de5a022-11b4-414d-92b0-9157e56abd52	2026-11-04 11:30:59.417866-03
9c7f2945-7ef3-4da5-82eb-aa5047148bda	c114a70b-f0cd-4fcd-90ab-0bda39839390	\N	modelo_cartaz.jpg	anexo_1793802659409-92e024eb22e9425d.jpg	uploads\\attachments\\anexo_1793802659409-92e024eb22e9425d.jpg	image/jpeg	27	3de5a022-11b4-414d-92b0-9157e56abd52	2026-11-04 11:30:59.418877-03
82784896-7320-4b1f-b57d-f7afb2847578	c114a70b-f0cd-4fcd-90ab-0bda39839390	\N	arte_digital.webp	anexo_1793802659409-35f37116c81a2e31.webp	uploads\\attachments\\anexo_1793802659409-35f37116c81a2e31.webp	image/webp	44	3de5a022-11b4-414d-92b0-9157e56abd52	2026-11-04 11:30:59.419895-03
da0c2334-3850-462e-9a27-b5f67f94132d	a05fd76d-68f6-4a52-b198-bd45e6c61337	\N	modelo_placa.png	anexo_1793802804107-aeb9e879bd240791.png	uploads\\attachments\\anexo_1793802804107-aeb9e879bd240791.png	image/png	67	3de5a022-11b4-414d-92b0-9157e56abd52	2026-11-04 11:33:24.112762-03
f6d41adf-9540-403e-9acf-b69028d1f612	b0bbf4c6-80e9-4a9a-bf68-66ccd1556a57	\N	referencia_1.png	anexo_1793802804123-ded5e0aecaaabcdf.png	uploads\\attachments\\anexo_1793802804123-ded5e0aecaaabcdf.png	image/png	67	3de5a022-11b4-414d-92b0-9157e56abd52	2026-11-04 11:33:24.131727-03
dfb3adea-615d-43d4-813c-431a199a0b9a	b0bbf4c6-80e9-4a9a-bf68-66ccd1556a57	\N	modelo_cartaz.jpg	anexo_1793802804123-ac464ea0f3f2294d.jpg	uploads\\attachments\\anexo_1793802804123-ac464ea0f3f2294d.jpg	image/jpeg	27	3de5a022-11b4-414d-92b0-9157e56abd52	2026-11-04 11:33:24.132687-03
492d0afe-5b9a-44c4-a729-c95acf3d6a4a	b0bbf4c6-80e9-4a9a-bf68-66ccd1556a57	\N	arte_digital.webp	anexo_1793802804123-866d54c8861241d0.webp	uploads\\attachments\\anexo_1793802804123-866d54c8861241d0.webp	image/webp	44	3de5a022-11b4-414d-92b0-9157e56abd52	2026-11-04 11:33:24.133609-03
b40cfef7-3e22-45f6-9f63-266e0f3b208a	29ac690e-74b3-4f42-8e8d-eb513bcaceb0	\N	modelo_placa.png	anexo_1793802841734-e21bfb74b903242d.png	uploads\\attachments\\anexo_1793802841734-e21bfb74b903242d.png	image/png	67	3de5a022-11b4-414d-92b0-9157e56abd52	2026-11-04 11:34:01.744077-03
5d0c5de3-6796-406c-ac35-05177bf02260	d8deb138-3035-4b8e-930e-eb4977eabe5d	\N	referencia_1.png	anexo_1793802841753-6fcd20fae853309c.png	uploads\\attachments\\anexo_1793802841753-6fcd20fae853309c.png	image/png	67	3de5a022-11b4-414d-92b0-9157e56abd52	2026-11-04 11:34:01.762655-03
52ae70a1-366e-4f10-adb4-307cde778efa	d8deb138-3035-4b8e-930e-eb4977eabe5d	\N	modelo_cartaz.jpg	anexo_1793802841754-d950fbfdeb4d2d11.jpg	uploads\\attachments\\anexo_1793802841754-d950fbfdeb4d2d11.jpg	image/jpeg	27	3de5a022-11b4-414d-92b0-9157e56abd52	2026-11-04 11:34:01.763796-03
2e23cd48-dfca-4385-a825-189866c1efef	d8deb138-3035-4b8e-930e-eb4977eabe5d	\N	arte_digital.webp	anexo_1793802841754-f23243350abfcf7c.webp	uploads\\attachments\\anexo_1793802841754-f23243350abfcf7c.webp	image/webp	44	3de5a022-11b4-414d-92b0-9157e56abd52	2026-11-04 11:34:01.764791-03
9d0b2a96-7803-48f6-800d-ebeef654f1ea	6c803295-b079-4246-8192-0fc3e575e2df	\N	modelo_placa.png	anexo_1793802914820-751f55b081c635d9.png	uploads\\attachments\\anexo_1793802914820-751f55b081c635d9.png	image/png	67	3de5a022-11b4-414d-92b0-9157e56abd52	2026-11-04 11:35:14.828213-03
9bb099ab-a548-4845-a14f-aa7a5d59345f	7fd9dfaa-40f6-47e4-8a0c-d6abeec27e1e	\N	referencia_1.png	anexo_1793802914841-345c5c4d8d51997b.png	uploads\\attachments\\anexo_1793802914841-345c5c4d8d51997b.png	image/png	67	3de5a022-11b4-414d-92b0-9157e56abd52	2026-11-04 11:35:14.852947-03
9037a0bf-d9f4-49cc-abc4-6e10d4ad25e3	7fd9dfaa-40f6-47e4-8a0c-d6abeec27e1e	\N	modelo_cartaz.jpg	anexo_1793802914842-f23103b391c4ae8b.jpg	uploads\\attachments\\anexo_1793802914842-f23103b391c4ae8b.jpg	image/jpeg	27	3de5a022-11b4-414d-92b0-9157e56abd52	2026-11-04 11:35:14.854527-03
8307829b-351b-4825-947e-9c4d92a82356	7fd9dfaa-40f6-47e4-8a0c-d6abeec27e1e	\N	arte_digital.webp	anexo_1793802914842-c61f73b0d5cda3e4.webp	uploads\\attachments\\anexo_1793802914842-c61f73b0d5cda3e4.webp	image/webp	44	3de5a022-11b4-414d-92b0-9157e56abd52	2026-11-04 11:35:14.855866-03
\.


--
-- Data for Name: atribuicoes_chamados; Type: TABLE DATA; Schema: public; Owner: mp_app
--

COPY public.atribuicoes_chamados (id, chamado_id, tecnico_anterior_id, tecnico_novo_id, atribuido_por_id, motivo, created_at) FROM stdin;
54a2b43b-e9b4-4cd7-bf33-8583139ebae1	ff28c045-644d-4f03-b29d-875dc9ba2650	\N	e1eaa64d-b091-414e-ac53-f442f7170db3	e1eaa64d-b091-414e-ac53-f442f7170db3	Chamado assumido na fila de atendimento	2026-11-03 14:58:59.404553-03
8fd6103a-e9f0-4fc1-b34e-25e0c9c8c38d	31d6c13f-a2c4-41df-b20d-92fcf0f3e152	\N	e1eaa64d-b091-414e-ac53-f442f7170db3	e1eaa64d-b091-414e-ac53-f442f7170db3	Chamado assumido na fila de atendimento	2026-11-04 16:11:20.864733-03
d3c0535e-dc17-4005-9017-dd2fba5cab38	78ec6432-5c8a-47e2-8cca-2971c55e7d39	\N	e1eaa64d-b091-414e-ac53-f442f7170db3	e1eaa64d-b091-414e-ac53-f442f7170db3	Chamado assumido na fila de atendimento	2026-11-24 13:46:21.632431-03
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
0bcd1f65-8bb0-40dd-906d-590098049816	7681fa8d-df14-496d-9e8f-d9c94acfb4e7	login_sucesso	usuarios	7681fa8d-df14-496d-9e8f-d9c94acfb4e7	\N	{"login": "abelardojunior"}	127.0.0.1	Desconhecido	2026-11-03 10:05:01.541458-03
bab1b1bf-d9b3-4294-8195-d6712580b185	bb70d913-9e9e-48a1-b07b-a744998f601a	login_falha	usuarios	bb70d913-9e9e-48a1-b07b-a744998f601a	\N	{"login": "master.admin", "motivo": "Senha incorreta"}	127.0.0.1	Desconhecido	2026-11-03 10:05:01.713556-03
15703d7e-03cc-4e0b-8b45-d723415c9b80	bb70d913-9e9e-48a1-b07b-a744998f601a	login_sucesso	usuarios	bb70d913-9e9e-48a1-b07b-a744998f601a	\N	{"login": "master.admin"}	127.0.0.1	Desconhecido	2026-11-03 10:05:11.625955-03
ebac9f32-5554-402d-9fc0-1fb9f94744e4	7681fa8d-df14-496d-9e8f-d9c94acfb4e7	login_sucesso	usuarios	7681fa8d-df14-496d-9e8f-d9c94acfb4e7	\N	{"login": "abelardojunior"}	127.0.0.1	Desconhecido	2026-11-03 10:05:51.288038-03
2ed52064-d8cc-4b3c-9de8-8c09ba72ea2d	7681fa8d-df14-496d-9e8f-d9c94acfb4e7	alteracao_senha	usuarios	7681fa8d-df14-496d-9e8f-d9c94acfb4e7	\N	\N	127.0.0.1	Desconhecido	2026-11-03 10:05:51.542552-03
ea15975f-df3f-4705-8eee-655172bd55bf	7681fa8d-df14-496d-9e8f-d9c94acfb4e7	login_falha	usuarios	7681fa8d-df14-496d-9e8f-d9c94acfb4e7	\N	{"login": "abelardojunior", "motivo": "Senha incorreta"}	127.0.0.1	Desconhecido	2026-11-03 10:05:51.667201-03
c38ef8e5-3199-4c93-ac8a-d857e082ca14	7681fa8d-df14-496d-9e8f-d9c94acfb4e7	login_sucesso	usuarios	7681fa8d-df14-496d-9e8f-d9c94acfb4e7	\N	{"login": "abelardojunior"}	127.0.0.1	Desconhecido	2026-11-03 10:05:51.799809-03
60b39076-f283-4e9a-9d34-9d5aa5efad37	7681fa8d-df14-496d-9e8f-d9c94acfb4e7	alteracao_senha	usuarios	7681fa8d-df14-496d-9e8f-d9c94acfb4e7	\N	\N	127.0.0.1	Desconhecido	2026-11-03 10:05:52.037043-03
7196fa14-cc2d-49da-9612-bff1a91693dc	\N	login_falha	usuarios	\N	\N	{"login": "master", "motivo": "Usuário não encontrado"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 10:44:11.700095-03
fbe2c650-9516-4be8-9072-46470a7fe107	\N	login_falha	usuarios	\N	\N	{"login": "master", "motivo": "Usuário não encontrado"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 10:44:17.16767-03
c8aac7b2-148c-4c00-b892-a8068e79184d	42014cfb-de9c-4181-abfa-4ef34b2f4465	login_sucesso	usuarios	42014cfb-de9c-4181-abfa-4ef34b2f4465	\N	{"login": "alexandraalves"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 10:45:09.800934-03
50f8c8c7-deeb-4485-bd8b-8bc028620a2c	42014cfb-de9c-4181-abfa-4ef34b2f4465	alteracao_senha	usuarios	42014cfb-de9c-4181-abfa-4ef34b2f4465	\N	\N	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 10:45:26.500918-03
c3cb3003-7b5e-4410-a0ad-cceee395edd0	\N	login_falha	usuarios	\N	\N	{"login": "master", "motivo": "Usuário não encontrado"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 10:45:46.924835-03
339da6e0-83d9-4936-9d8b-7e38f2391c09	\N	login_falha	usuarios	\N	\N	{"login": "master", "motivo": "Usuário não encontrado"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 10:45:53.381043-03
fd29cd6b-f864-489f-b93f-ce69955ad2ad	\N	login_falha	usuarios	\N	\N	{"login": "master", "motivo": "Usuário não encontrado"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 10:46:02.122018-03
339615b1-6538-4dfe-b1d0-0378ea894aca	\N	login_bloqueado_rate_limit	usuarios	\N	\N	{"login": "master", "motivo": "Excesso de tentativas. Bloqueado por 297s"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 10:46:05.594215-03
31144312-bbe4-4d97-bd39-a29e056dab35	\N	login_bloqueado_rate_limit	usuarios	\N	\N	{"login": "master", "motivo": "Excesso de tentativas. Bloqueado por 293s"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 10:46:09.522802-03
726ed75b-5b27-42bc-87bf-0cb3b3136f5a	bb70d913-9e9e-48a1-b07b-a744998f601a	login_sucesso	usuarios	bb70d913-9e9e-48a1-b07b-a744998f601a	\N	{"login": "master.admin"}	127.0.0.1	Desconhecido	2026-11-03 10:53:11.546102-03
bc5b6522-d201-4393-8b4c-68a2c3ad54ae	bb70d913-9e9e-48a1-b07b-a744998f601a	login_sucesso	usuarios	bb70d913-9e9e-48a1-b07b-a744998f601a	\N	{"login": "master.admin"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 10:57:00.705827-03
78dafb32-69df-49d1-ad25-afc31215a3e2	bb70d913-9e9e-48a1-b07b-a744998f601a	edicao_usuario	usuarios	e1eaa64d-b091-414e-ac53-f442f7170db3	{"id": "e1eaa64d-b091-414e-ac53-f442f7170db3", "re": "10974", "nome": "Maicon Spitzer", "ativo": true, "cargo": "Analista TI", "email": "carlos.mendes@santacasadepelotas.com.br", "login": "maiconspitzer", "setor_id": "03acb1b0-6362-4cb1-8852-dd15af922fa2", "perfil_id": "384a9efb-4181-4949-b5e7-ada7d10d85d5", "avatar_url": null, "created_at": "2026-10-26T11:31:24.562Z", "senha_hash": "$2a$10$tJSftPPDL.h4AxusLdraZuG2iQY0Cyfuz6.Y3X4FHB7xnrX/BGQ6i", "updated_at": "2026-10-26T13:52:14.667Z", "pode_atender": true, "trocar_senha": false, "perfil_codigo": "tecnico", "telefone_ramal": null}	{"id": "e1eaa64d-b091-414e-ac53-f442f7170db3", "re": "10974", "nome": "Maicon Spitzer", "ativo": true, "cargo": "Analista de Desenvolvimento", "email": "maicon@santacasadepelotas.com.br", "login": "maiconspitzer", "updated_at": "2026-11-03T13:58:05.288Z", "pode_atender": true, "trocar_senha": false}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 10:58:05.290432-03
a6837dc0-9de6-40df-8685-59b7ed308ddb	bb70d913-9e9e-48a1-b07b-a744998f601a	edicao_usuario	usuarios	0778a025-2b8a-4276-a036-b2b176e76e24	{"id": "0778a025-2b8a-4276-a036-b2b176e76e24", "re": "00002", "nome": "Gabriel Lang", "ativo": true, "cargo": "Gerente de T.I", "email": "gestor.ti@santacasadepelotas.com.br", "login": "gabriel", "setor_id": "03acb1b0-6362-4cb1-8852-dd15af922fa2", "perfil_id": "514da07c-6a7f-49cd-a222-b75f0f7cb62a", "avatar_url": null, "created_at": "2026-10-26T11:31:24.559Z", "senha_hash": "$2a$10$tJSftPPDL.h4AxusLdraZuG2iQY0Cyfuz6.Y3X4FHB7xnrX/BGQ6i", "updated_at": "2026-10-26T13:53:40.966Z", "pode_atender": true, "trocar_senha": false, "perfil_codigo": "gestor", "telefone_ramal": null}	{"id": "0778a025-2b8a-4276-a036-b2b176e76e24", "re": "8602", "nome": "Gabriel Lang", "ativo": true, "cargo": "Gerente de T.I", "email": "gabriel@santacasadepelotas.com.br", "login": "gabriel", "updated_at": "2026-11-03T13:59:37.685Z", "pode_atender": true, "trocar_senha": false}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 10:59:37.687669-03
2de670db-afa1-4e27-8f6e-e02a90c2a89f	bb70d913-9e9e-48a1-b07b-a744998f601a	criacao_usuario	usuarios	9f78577e-19c0-4792-b74e-ba11e9fcc895	\N	{"id": "9f78577e-19c0-4792-b74e-ba11e9fcc895", "re": "8688", "nome": "Estefanio Niemczewsk", "ativo": true, "cargo": "Analista de Desenvolvimento", "email": "estefanio@santacasadepelotas.com.br", "login": "estefanio", "created_at": "2026-11-03T14:01:43.049Z", "pode_atender": true}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 11:01:43.05239-03
73175a2a-f687-42e9-bfd7-87279d4aba71	bb70d913-9e9e-48a1-b07b-a744998f601a	edicao_usuario	usuarios	fb735ad6-9795-498a-82b9-7d31d5da13d8	{"id": "fb735ad6-9795-498a-82b9-7d31d5da13d8", "re": "00005", "nome": "Cristian Almeirda", "ativo": true, "cargo": "Analista de Redes", "email": "fernanda.alves@santacasadepelotas.com.br", "login": "cristian", "setor_id": "03acb1b0-6362-4cb1-8852-dd15af922fa2", "perfil_id": "384a9efb-4181-4949-b5e7-ada7d10d85d5", "avatar_url": null, "created_at": "2026-10-26T11:31:24.565Z", "senha_hash": "$2a$10$tJSftPPDL.h4AxusLdraZuG2iQY0Cyfuz6.Y3X4FHB7xnrX/BGQ6i", "updated_at": "2026-10-26T13:53:05.402Z", "pode_atender": true, "trocar_senha": false, "perfil_codigo": "tecnico", "telefone_ramal": null}	{"id": "fb735ad6-9795-498a-82b9-7d31d5da13d8", "re": "9910", "nome": "Cristian Almeirda", "ativo": true, "cargo": "Analista de Redes", "email": "cristian@santacasadepelotas.com.br", "login": "cristian", "updated_at": "2026-11-03T14:02:10.939Z", "pode_atender": true, "trocar_senha": false}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 11:02:10.943052-03
ca525e06-ab7a-4d57-bc6f-9a70ebeb0938	bb70d913-9e9e-48a1-b07b-a744998f601a	edicao_usuario	usuarios	6873de4f-bb32-49d7-a9d2-f9cdbb004028	{"id": "6873de4f-bb32-49d7-a9d2-f9cdbb004028", "re": "00004", "nome": "Rafael Pereira", "ativo": true, "cargo": "Técnico de Redes e Infraestrutura", "email": "lucas.ferreira@santacasadepelotas.com.br", "login": "rafael", "setor_id": "03acb1b0-6362-4cb1-8852-dd15af922fa2", "perfil_id": "384a9efb-4181-4949-b5e7-ada7d10d85d5", "avatar_url": null, "created_at": "2026-10-26T11:31:24.564Z", "senha_hash": "$2a$10$tJSftPPDL.h4AxusLdraZuG2iQY0Cyfuz6.Y3X4FHB7xnrX/BGQ6i", "updated_at": "2026-10-26T13:52:38.276Z", "pode_atender": true, "trocar_senha": false, "perfil_codigo": "tecnico", "telefone_ramal": null}	{"id": "6873de4f-bb32-49d7-a9d2-f9cdbb004028", "re": "00004", "nome": "Rafael Pereira", "ativo": true, "cargo": "Assistente de T.I", "email": "rafael@santacasadepelotas.com.br", "login": "rafael", "updated_at": "2026-11-03T14:02:47.196Z", "pode_atender": true, "trocar_senha": false}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 11:02:47.197542-03
464ab5a5-f2fc-4f5c-b522-20abb4c36b0d	bb70d913-9e9e-48a1-b07b-a744998f601a	edicao_setor	setores	d4f9a700-91f7-40b5-ada6-c218794c9250	{"id": "d4f9a700-91f7-40b5-ada6-c218794c9250", "nome": "Engenharia Clínica", "ativo": true, "sigla": "ENG_CLINICA", "created_at": "2026-10-26T13:55:43.402Z", "updated_at": "2026-10-26T13:55:43.402Z", "eh_setor_atendimento": true}	{"id": "d4f9a700-91f7-40b5-ada6-c218794c9250", "nome": "Engenharia Clínica", "ativo": true, "sigla": "ENG_CLINICA", "created_at": "2026-10-26T13:55:43.402Z", "updated_at": "2026-11-03T14:19:09.883Z", "eh_setor_atendimento": false}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 11:19:09.884966-03
374771d7-0634-41aa-8766-1603b31af259	bb70d913-9e9e-48a1-b07b-a744998f601a	edicao_setor	setores	02bfcbc6-7d1f-4120-af0a-1ff85a0fab00	{"id": "02bfcbc6-7d1f-4120-af0a-1ff85a0fab00", "nome": "Manutenção Predial", "ativo": true, "sigla": "MANUTENCAO", "created_at": "2026-10-26T13:55:43.402Z", "updated_at": "2026-10-26T13:55:43.402Z", "eh_setor_atendimento": true}	{"id": "02bfcbc6-7d1f-4120-af0a-1ff85a0fab00", "nome": "Manutenção Predial", "ativo": true, "sigla": "MANUTENCAO", "created_at": "2026-10-26T13:55:43.402Z", "updated_at": "2026-11-03T14:19:18.082Z", "eh_setor_atendimento": false}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 11:19:18.083616-03
81ee8a56-d375-4cd4-b19b-fa8e3eb35601	bb70d913-9e9e-48a1-b07b-a744998f601a	edicao_setor	setores	8c5ce863-2714-4191-9de4-456a30ec1df4	{"id": "8c5ce863-2714-4191-9de4-456a30ec1df4", "nome": "Manutenção", "ativo": true, "sigla": "MANUTENCAO", "created_at": "2026-10-26T11:31:24.416Z", "updated_at": "2026-10-26T13:50:15.980Z", "eh_setor_atendimento": true}	{"id": "8c5ce863-2714-4191-9de4-456a30ec1df4", "nome": "Manutenção", "ativo": true, "sigla": "MANUTENCAO", "created_at": "2026-10-26T11:31:24.416Z", "updated_at": "2026-11-03T14:19:21.761Z", "eh_setor_atendimento": false}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 11:19:21.762359-03
d1a721e0-daf5-4aaa-b990-b77007304014	bb70d913-9e9e-48a1-b07b-a744998f601a	edicao_setor	setores	11180b37-5012-44df-8c56-9b2865a36b85	{"id": "11180b37-5012-44df-8c56-9b2865a36b85", "nome": "Patrimônio", "ativo": true, "sigla": "PATRIMONIO", "created_at": "2026-10-26T13:55:43.403Z", "updated_at": "2026-10-26T13:55:43.403Z", "eh_setor_atendimento": true}	{"id": "11180b37-5012-44df-8c56-9b2865a36b85", "nome": "Patrimônio", "ativo": true, "sigla": "PATRIMONIO", "created_at": "2026-10-26T13:55:43.403Z", "updated_at": "2026-11-03T14:19:25.380Z", "eh_setor_atendimento": false}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 11:19:25.381799-03
c75d6b3c-6c07-4f62-9f08-49b9fb32dfed	bb70d913-9e9e-48a1-b07b-a744998f601a	edicao_setor	setores	03acb1b0-6362-4cb1-8852-dd15af922fa2	{"id": "03acb1b0-6362-4cb1-8852-dd15af922fa2", "nome": "Tecnologia da Informação", "ativo": true, "sigla": "TI", "created_at": "2026-10-26T11:31:24.414Z", "updated_at": "2026-10-26T11:31:24.414Z", "eh_setor_atendimento": true}	{"id": "03acb1b0-6362-4cb1-8852-dd15af922fa2", "nome": "Tecnologia da Informação", "ativo": true, "sigla": "TI", "created_at": "2026-10-26T11:31:24.414Z", "updated_at": "2026-11-03T14:19:30.555Z", "eh_setor_atendimento": false}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 11:19:30.556291-03
b646950d-92b0-4d5c-a1f6-3a6d007fc7a0	bb70d913-9e9e-48a1-b07b-a744998f601a	edicao_setor	setores	96e641c0-36e9-434b-b1d2-6c0382931b7c	{"id": "96e641c0-36e9-434b-b1d2-6c0382931b7c", "nome": "Tecnologia da Informação", "ativo": true, "sigla": "TI", "created_at": "2026-10-26T13:55:43.400Z", "updated_at": "2026-10-26T13:55:43.400Z", "eh_setor_atendimento": true}	{"id": "96e641c0-36e9-434b-b1d2-6c0382931b7c", "nome": "Tecnologia da Informação", "ativo": true, "sigla": "TI", "created_at": "2026-10-26T13:55:43.400Z", "updated_at": "2026-11-03T14:19:34.686Z", "eh_setor_atendimento": false}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 11:19:34.687518-03
6a7a125b-d4e5-47ea-b8ef-fe5cef82fdca	bb70d913-9e9e-48a1-b07b-a744998f601a	login_sucesso	usuarios	bb70d913-9e9e-48a1-b07b-a744998f601a	\N	{"login": "master.admin"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 11:35:16.089245-03
9e8ac65d-846b-4ca0-91a2-f3a74643a5a0	bb70d913-9e9e-48a1-b07b-a744998f601a	edicao_setor	setores	a79a0063-8638-4f9c-bb05-96a79548fa13	{"id": "a79a0063-8638-4f9c-bb05-96a79548fa13", "nome": "Bloco Cirúrgico", "ativo": true, "sigla": "BLOCO_CIRURGICO", "created_at": "2026-10-26T13:55:43.404Z", "updated_at": "2026-10-26T13:55:43.404Z", "eh_setor_atendimento": false}	{"id": "a79a0063-8638-4f9c-bb05-96a79548fa13", "nome": "desativado", "ativo": false, "sigla": "BLOCO_CIRURGICO", "created_at": "2026-10-26T13:55:43.404Z", "updated_at": "2026-11-03T14:35:34.395Z", "eh_setor_atendimento": false}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 11:35:34.399337-03
80367f0f-a8fe-4490-8b0f-e23665b1df2d	bb70d913-9e9e-48a1-b07b-a744998f601a	edicao_setor	setores	e717dfb5-3c63-436a-b5de-d261aeae70d5	{"id": "e717dfb5-3c63-436a-b5de-d261aeae70d5", "nome": "Engenharia Clínica", "ativo": true, "sigla": "ENG_CLINICA", "created_at": "2026-10-26T11:31:24.417Z", "updated_at": "2026-10-26T13:50:09.048Z", "eh_setor_atendimento": false}	{"id": "e717dfb5-3c63-436a-b5de-d261aeae70d5", "nome": "desativado2", "ativo": false, "sigla": "ENG_CLINICA", "created_at": "2026-10-26T11:31:24.417Z", "updated_at": "2026-11-03T14:35:43.235Z", "eh_setor_atendimento": false}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 11:35:43.237169-03
15279fb6-0f01-4533-b685-2fb38f9ad5ac	bb70d913-9e9e-48a1-b07b-a744998f601a	edicao_setor	setores	85be4ca8-4f3a-4af0-819e-7a6a61b55ed7	{"id": "85be4ca8-4f3a-4af0-819e-7a6a61b55ed7", "nome": "Farmácia Hospitalar", "ativo": true, "sigla": "FARMACIA", "created_at": "2026-10-26T13:55:43.407Z", "updated_at": "2026-10-26T13:55:43.407Z", "eh_setor_atendimento": false}	{"id": "85be4ca8-4f3a-4af0-819e-7a6a61b55ed7", "nome": "Farmácia Bloco", "ativo": true, "sigla": "FARMACIA", "created_at": "2026-10-26T13:55:43.407Z", "updated_at": "2026-11-03T14:35:52.940Z", "eh_setor_atendimento": false}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 11:35:52.941274-03
3de6ad50-4caa-4c98-a45b-3ba67c5ca307	bb70d913-9e9e-48a1-b07b-a744998f601a	edicao_setor	setores	02bfcbc6-7d1f-4120-af0a-1ff85a0fab00	{"id": "02bfcbc6-7d1f-4120-af0a-1ff85a0fab00", "nome": "Manutenção Predial", "ativo": true, "sigla": "MANUTENCAO", "created_at": "2026-10-26T13:55:43.402Z", "updated_at": "2026-11-03T14:19:18.082Z", "eh_setor_atendimento": false}	{"id": "02bfcbc6-7d1f-4120-af0a-1ff85a0fab00", "nome": "desativado3", "ativo": false, "sigla": "MANUTENCAO", "created_at": "2026-10-26T13:55:43.402Z", "updated_at": "2026-11-03T14:36:03.831Z", "eh_setor_atendimento": false}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 11:36:03.832876-03
2b7eb0bc-8f6c-4169-98a9-d2cde63530f3	bb70d913-9e9e-48a1-b07b-a744998f601a	edicao_setor	setores	11180b37-5012-44df-8c56-9b2865a36b85	{"id": "11180b37-5012-44df-8c56-9b2865a36b85", "nome": "Patrimônio", "ativo": true, "sigla": "PATRIMONIO", "created_at": "2026-10-26T13:55:43.403Z", "updated_at": "2026-11-03T14:19:25.380Z", "eh_setor_atendimento": false}	{"id": "11180b37-5012-44df-8c56-9b2865a36b85", "nome": "Patrimônio", "ativo": false, "sigla": "PATRIMONIO", "created_at": "2026-10-26T13:55:43.403Z", "updated_at": "2026-11-03T14:36:14.474Z", "eh_setor_atendimento": false}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 11:36:14.475435-03
a219a2b9-67bf-4923-93a5-7e38f3c4c4df	bb70d913-9e9e-48a1-b07b-a744998f601a	edicao_setor	setores	f9cf7e3f-1737-425a-8c57-eabf1232cd78	{"id": "f9cf7e3f-1737-425a-8c57-eabf1232cd78", "nome": "Posto de Enfermagem 3º Andar", "ativo": true, "sigla": "ENFERMAGEM_3", "created_at": "2026-10-26T13:55:43.404Z", "updated_at": "2026-10-26T13:55:43.404Z", "eh_setor_atendimento": false}	{"id": "f9cf7e3f-1737-425a-8c57-eabf1232cd78", "nome": "Posto de Enfermagem 3º Andar", "ativo": false, "sigla": "ENFERMAGEM_3", "created_at": "2026-10-26T13:55:43.404Z", "updated_at": "2026-11-03T14:36:21.094Z", "eh_setor_atendimento": false}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 11:36:21.095592-03
a8a2b315-b21d-4d28-ae7f-15e652e5011b	bb70d913-9e9e-48a1-b07b-a744998f601a	edicao_setor	setores	8c3fe7f0-9272-442e-a863-97d6559de91b	{"id": "8c3fe7f0-9272-442e-a863-97d6559de91b", "nome": "Recepção Central", "ativo": true, "sigla": "RECEPCAO", "created_at": "2026-10-26T13:55:43.405Z", "updated_at": "2026-10-26T13:55:43.405Z", "eh_setor_atendimento": false}	{"id": "8c3fe7f0-9272-442e-a863-97d6559de91b", "nome": "Recepção Central", "ativo": false, "sigla": "RECEPCAO", "created_at": "2026-10-26T13:55:43.405Z", "updated_at": "2026-11-03T14:36:30.959Z", "eh_setor_atendimento": false}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 11:36:30.960389-03
ecc07c6b-d30c-4237-a393-642828cab28d	bb70d913-9e9e-48a1-b07b-a744998f601a	edicao_setor	setores	96e641c0-36e9-434b-b1d2-6c0382931b7c	{"id": "96e641c0-36e9-434b-b1d2-6c0382931b7c", "nome": "Tecnologia da Informação", "ativo": true, "sigla": "TI", "created_at": "2026-10-26T13:55:43.400Z", "updated_at": "2026-11-03T14:19:34.686Z", "eh_setor_atendimento": false}	{"id": "96e641c0-36e9-434b-b1d2-6c0382931b7c", "nome": "desativado4", "ativo": true, "sigla": "TI", "created_at": "2026-10-26T13:55:43.400Z", "updated_at": "2026-11-03T14:36:41.583Z", "eh_setor_atendimento": false}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 11:36:41.585065-03
3f7d5701-7a9f-48bc-843f-12a1dc373afa	bb70d913-9e9e-48a1-b07b-a744998f601a	edicao_setor	setores	03acb1b0-6362-4cb1-8852-dd15af922fa2	{"id": "03acb1b0-6362-4cb1-8852-dd15af922fa2", "nome": "Tecnologia da Informação", "ativo": true, "sigla": "TI", "created_at": "2026-10-26T11:31:24.414Z", "updated_at": "2026-11-03T14:19:30.555Z", "eh_setor_atendimento": false}	{"id": "03acb1b0-6362-4cb1-8852-dd15af922fa2", "nome": "Tecnologia da Informação", "ativo": true, "sigla": "TI", "created_at": "2026-10-26T11:31:24.414Z", "updated_at": "2026-11-03T14:36:47.143Z", "eh_setor_atendimento": true}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 11:36:47.144507-03
a8da046e-a3c6-4897-8bde-73611044ccdc	bb70d913-9e9e-48a1-b07b-a744998f601a	edicao_usuario	usuarios	0778a025-2b8a-4276-a036-b2b176e76e24	{"id": "0778a025-2b8a-4276-a036-b2b176e76e24", "re": "8602", "nome": "Gabriel Lang", "ativo": true, "cargo": "Gerente de T.I", "email": "gabriel@santacasadepelotas.com.br", "login": "gabriel", "setor_id": "03acb1b0-6362-4cb1-8852-dd15af922fa2", "perfil_id": "514da07c-6a7f-49cd-a222-b75f0f7cb62a", "avatar_url": null, "created_at": "2026-10-26T11:31:24.559Z", "senha_hash": "$2a$10$tJSftPPDL.h4AxusLdraZuG2iQY0Cyfuz6.Y3X4FHB7xnrX/BGQ6i", "updated_at": "2026-11-03T13:59:37.685Z", "pode_atender": true, "trocar_senha": false, "perfil_codigo": "gestor", "telefone_ramal": null}	{"id": "0778a025-2b8a-4276-a036-b2b176e76e24", "re": "8602", "nome": "Gabriel Lang", "ativo": true, "cargo": "Gerente de T.I", "email": "gabriel@santacasadepelotas.com.br", "login": "gabriel", "updated_at": "2026-11-03T14:37:03.590Z", "pode_atender": true, "trocar_senha": false}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 11:37:03.593372-03
3b5d6915-6fa8-4b35-a05e-23dd51b0c281	bb70d913-9e9e-48a1-b07b-a744998f601a	login_sucesso	usuarios	bb70d913-9e9e-48a1-b07b-a744998f601a	\N	{"login": "master.admin"}	127.0.0.1	Desconhecido	2026-11-03 11:42:11.039688-03
c237361e-de7d-438f-b756-ac7edf946c5a	bb70d913-9e9e-48a1-b07b-a744998f601a	abertura_chamado	chamados	eb9b5748-daf6-4c5d-bcbd-7cb49e68111c	\N	{"protocolo": "SC-202611-1000"}	127.0.0.1	Desconhecido	2026-11-03 11:42:11.150292-03
b7f561d0-2969-4ec8-ad22-698fcfbf39db	bb70d913-9e9e-48a1-b07b-a744998f601a	edicao_setor	setores	a6753b7f-957b-48be-a434-aa6186881aeb	{"id": "a6753b7f-957b-48be-a434-aa6186881aeb", "nome": "MANUTENCAO", "ativo": true, "sigla": "MANUTENCAO", "created_at": "2026-11-03T14:38:13.644Z", "updated_at": "2026-11-03T14:38:13.644Z", "eh_setor_atendimento": false}	{"id": "a6753b7f-957b-48be-a434-aa6186881aeb", "nome": "MANUTENCAO", "ativo": true, "sigla": "MANUTENCAO", "created_at": "2026-11-03T14:38:13.644Z", "updated_at": "2026-11-03T14:50:56.474Z", "eh_setor_atendimento": true}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 11:50:56.477297-03
29a727d2-2d6d-4540-a4b3-84569275ff13	bb70d913-9e9e-48a1-b07b-a744998f601a	edicao_setor	setores	f4ee0157-8f78-471d-a44d-ab8303dde0a0	{"id": "f4ee0157-8f78-471d-a44d-ab8303dde0a0", "nome": "COMUNICACOES", "ativo": true, "sigla": "COMUNICACOES", "created_at": "2026-11-03T14:38:13.644Z", "updated_at": "2026-11-03T14:38:13.644Z", "eh_setor_atendimento": false}	{"id": "f4ee0157-8f78-471d-a44d-ab8303dde0a0", "nome": "COMUNICACOES E MARKETING", "ativo": true, "sigla": "COMUNICACOES", "created_at": "2026-11-03T14:38:13.644Z", "updated_at": "2026-11-03T14:51:26.542Z", "eh_setor_atendimento": true}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 11:51:26.574961-03
fda7696a-ce9a-4711-95b6-7c79e090dce7	3de5a022-11b4-414d-92b0-9157e56abd52	abertura_chamado	chamados	ff28c045-644d-4f03-b29d-875dc9ba2650	\N	{"grupo_id": "6b69b5e5-c3db-4340-8feb-ddd5673ea1b7", "categoria": "software", "protocolo": "SC-202611-1000"}	127.0.0.1	Desconhecido	2026-11-03 14:58:58.997269-03
9781ba23-c59a-4846-9ceb-b9d9393180d0	3de5a022-11b4-414d-92b0-9157e56abd52	abertura_chamado	chamados	78fb0deb-a742-4707-8e70-75646ff7f971	\N	{"grupo_id": "6b69b5e5-c3db-4340-8feb-ddd5673ea1b7", "categoria": "hardware-rede", "protocolo": "SC-202611-1001"}	127.0.0.1	Desconhecido	2026-11-03 14:58:59.077321-03
da229c4c-80f9-4d74-82b5-7bc008af5b1b	3de5a022-11b4-414d-92b0-9157e56abd52	abertura_chamado	chamados	f352e109-a00b-4ce4-996e-cc6a542942c3	\N	{"grupo_id": "6b69b5e5-c3db-4340-8feb-ddd5673ea1b7", "categoria": "solicitar-login", "protocolo": "SC-202611-1002"}	127.0.0.1	Desconhecido	2026-11-03 14:58:59.131086-03
293319e4-d4c2-4c25-ab3e-1c808916cd7a	3de5a022-11b4-414d-92b0-9157e56abd52	abertura_chamado	chamados	4f993171-13cb-43ca-b784-1dcb86e1975d	\N	{"grupo_id": "6b69b5e5-c3db-4340-8feb-ddd5673ea1b7", "categoria": "relatorio", "protocolo": "SC-202611-1003"}	127.0.0.1	Desconhecido	2026-11-03 14:58:59.163333-03
a416fae4-56a7-4365-a1ef-0d608ccd06df	3de5a022-11b4-414d-92b0-9157e56abd52	abertura_chamado	chamados	9e608094-2ee8-40de-ac2d-1dd6edc0ef64	\N	{"grupo_id": "6b69b5e5-c3db-4340-8feb-ddd5673ea1b7", "categoria": "novo-programa", "protocolo": "SC-202611-1004"}	127.0.0.1	Desconhecido	2026-11-03 14:58:59.198425-03
d76d2fd5-253e-4c4d-9e7f-7ffb8601d9e8	3de5a022-11b4-414d-92b0-9157e56abd52	abertura_chamado	chamados	9296bf61-d9ac-4a91-a647-99e756bd0561	\N	{"grupo_id": "f2f142a8-f1fb-479d-b160-48bb9d989910", "categoria": "marketing", "protocolo": "SC-202611-1005"}	127.0.0.1	Desconhecido	2026-11-03 14:58:59.228607-03
0d24d701-6573-4351-8d24-6880ce99d9f1	3de5a022-11b4-414d-92b0-9157e56abd52	abertura_chamado	chamados	87752d9e-3edf-457b-82cc-c37e9dbffda4	\N	{"grupo_id": "d96f9cd3-cea6-44ad-ae56-13d1ba0b2e56", "categoria": "manutencao", "protocolo": "SC-202611-1006"}	127.0.0.1	Desconhecido	2026-11-03 14:58:59.267967-03
8b8b2aaa-076f-490c-9af9-6d412d797924	e1eaa64d-b091-414e-ac53-f442f7170db3	assumir_chamado	chamados	ff28c045-644d-4f03-b29d-875dc9ba2650	{"tecnico_anterior": null}	{"tecnico_novo": "e1eaa64d-b091-414e-ac53-f442f7170db3"}	127.0.0.1	Desconhecido	2026-11-03 14:58:59.412517-03
1e6ecfe2-a909-454d-8b34-0d0dc21a62b5	bb70d913-9e9e-48a1-b07b-a744998f601a	edicao_usuario	usuarios	bb70d913-9e9e-48a1-b07b-a744998f601a	{"id": "bb70d913-9e9e-48a1-b07b-a744998f601a", "re": "00001", "nome": "Administrador Master", "ativo": true, "cargo": "Coordenador Geral de Sistemas", "email": "master@santacasadepelotas.com.br", "login": "master.admin", "setor_id": null, "perfil_id": "221860de-9ca6-4b33-abfc-21215480c61b", "avatar_url": null, "created_at": "2026-10-26T11:31:24.549Z", "senha_hash": "$2a$10$Og/dYQYuuGSx/1/lnnUXK..3NZcgG/yFJQqbwAaCu0awLuGMj18EK", "updated_at": "2026-10-26T11:31:24.549Z", "pode_atender": true, "trocar_senha": false, "perfil_codigo": "master", "telefone_ramal": null}	{"id": "bb70d913-9e9e-48a1-b07b-a744998f601a", "re": "00001", "nome": "Administrador Master", "ativo": true, "cargo": "Coordenador Geral de Sistemas", "email": "master@santacasadepelotas.com.br", "login": "master.admin", "updated_at": "2026-11-03T18:05:34.303Z", "pode_atender": true, "trocar_senha": false}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 15:05:34.309478-03
e5d4b468-883f-47c8-8085-0876e846f180	42014cfb-de9c-4181-abfa-4ef34b2f4465	login_sucesso	usuarios	42014cfb-de9c-4181-abfa-4ef34b2f4465	\N	{"login": "alexandraalves"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 15:07:42.432221-03
08c34607-7054-4472-b542-b33ac6baadcb	bb70d913-9e9e-48a1-b07b-a744998f601a	login_falha	usuarios	bb70d913-9e9e-48a1-b07b-a744998f601a	\N	{"login": "master.admin", "motivo": "Senha incorreta"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 15:15:34.154778-03
cbbb7e33-0892-4a48-a017-95507ba44193	bb70d913-9e9e-48a1-b07b-a744998f601a	login_sucesso	usuarios	bb70d913-9e9e-48a1-b07b-a744998f601a	\N	{"login": "master.admin"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 15:15:43.006957-03
8ac79a9c-9b49-4d32-890d-4eb3997db0e1	42014cfb-de9c-4181-abfa-4ef34b2f4465	login_sucesso	usuarios	42014cfb-de9c-4181-abfa-4ef34b2f4465	\N	{"login": "alexandraalves"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 15:20:26.848717-03
c551792c-5c61-42de-b2c7-d988220d9ed0	bb70d913-9e9e-48a1-b07b-a744998f601a	login_sucesso	usuarios	bb70d913-9e9e-48a1-b07b-a744998f601a	\N	{"login": "master.admin"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 15:21:19.435552-03
d9ddcd62-cecd-465a-8de4-7f32af644b64	bb70d913-9e9e-48a1-b07b-a744998f601a	criacao_usuario	usuarios	a9d710dc-5e5a-4915-aa9b-d2f6acf7760f	\N	{"id": "a9d710dc-5e5a-4915-aa9b-d2f6acf7760f", "re": "119922", "nome": "DANIEL ILHA CAMPOS", "ativo": true, "cargo": null, "email": null, "login": "danielc", "created_at": "2026-11-03T18:25:03.178Z", "pode_atender": true}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 15:25:03.222131-03
059825cf-a206-4aee-83ef-278e170373d9	bb70d913-9e9e-48a1-b07b-a744998f601a	criacao_usuario	usuarios	fa1902f2-8da9-48dc-aef0-f40cbc7f2867	\N	{"id": "fa1902f2-8da9-48dc-aef0-f40cbc7f2867", "re": "0000012", "nome": "JULIO CESAR ROCHA", "ativo": true, "cargo": null, "email": null, "login": "juliorocha", "created_at": "2026-11-03T18:25:55.800Z", "pode_atender": true}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 15:25:55.803108-03
5dd8e292-e643-498c-a668-f3432de125a3	bb70d913-9e9e-48a1-b07b-a744998f601a	criacao_usuario	usuarios	f5d01ebe-bdc7-45c4-a8e0-fb1deb56141d	\N	{"id": "f5d01ebe-bdc7-45c4-a8e0-fb1deb56141d", "re": "000002", "nome": "BRUNO BARROS SCHIMITHES", "ativo": true, "cargo": null, "email": null, "login": "brunoschimites", "created_at": "2026-11-03T18:28:29.643Z", "pode_atender": false}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 15:28:29.645882-03
d953d279-10f5-4621-9ae0-b46ca5ef161c	bb70d913-9e9e-48a1-b07b-a744998f601a	edicao_usuario	usuarios	ce95df51-b889-4ee2-9737-21652d93c1cc	{"id": "ce95df51-b889-4ee2-9737-21652d93c1cc", "re": "johnlennon", "nome": "JOHN LENNON DE SOUZA MAGALHAES", "ativo": true, "cargo": null, "email": null, "login": "johnlennon", "setor_id": null, "perfil_id": "5b0b9e46-1490-4b1f-955d-2f96a6e62418", "avatar_url": null, "created_at": "2026-11-03T13:01:55.382Z", "senha_hash": "$2a$10$dCyVR4qjzK.AYsPJ8hTRcOvBQ.H7HFQT6TreGZRUYe4j2g8KLsIAq", "updated_at": "2026-11-03T13:01:55.382Z", "pode_atender": false, "trocar_senha": true, "perfil_codigo": "colaborador", "telefone_ramal": null}	{"id": "ce95df51-b889-4ee2-9737-21652d93c1cc", "re": "12300", "nome": "JOHN LENNON DE SOUZA MAGALHAES", "ativo": true, "cargo": "COORDENADOR ADMINISTRATIVO", "email": "", "login": "johnlennon", "updated_at": "2026-11-03T18:31:04.434Z", "pode_atender": true, "trocar_senha": true}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 15:31:04.43807-03
69724941-e58c-48c7-a8d4-04de7ec5c97f	bb70d913-9e9e-48a1-b07b-a744998f601a	edicao_usuario	usuarios	0079b8d6-92c6-4f92-85ff-1f424d8f2f23	{"id": "0079b8d6-92c6-4f92-85ff-1f424d8f2f23", "re": "samuels", "nome": "SAMUEL OLIVEIRA DA SILVEIRA", "ativo": true, "cargo": null, "email": null, "login": "samuels", "setor_id": null, "perfil_id": "5b0b9e46-1490-4b1f-955d-2f96a6e62418", "avatar_url": null, "created_at": "2026-11-03T13:01:55.382Z", "senha_hash": "$2a$10$dCyVR4qjzK.AYsPJ8hTRcOvBQ.H7HFQT6TreGZRUYe4j2g8KLsIAq", "updated_at": "2026-11-03T13:01:55.382Z", "pode_atender": false, "trocar_senha": true, "perfil_codigo": "colaborador", "telefone_ramal": null}	{"id": "0079b8d6-92c6-4f92-85ff-1f424d8f2f23", "re": "samuels", "nome": "SAMUEL OLIVEIRA DA SILVEIRA", "ativo": true, "cargo": "", "email": "", "login": "samuels", "updated_at": "2026-11-03T18:32:14.541Z", "pode_atender": false, "trocar_senha": true}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 15:32:14.545803-03
626c062e-58b0-4922-8193-98043b5522ad	bb70d913-9e9e-48a1-b07b-a744998f601a	edicao_usuario	usuarios	6b745987-33c1-456b-b7ce-a814a9e69811	{"id": "6b745987-33c1-456b-b7ce-a814a9e69811", "re": "luisgabriel", "nome": "LUIS GABRIEL CARRILHO", "ativo": true, "cargo": null, "email": null, "login": "luisgabriel", "setor_id": null, "perfil_id": "5b0b9e46-1490-4b1f-955d-2f96a6e62418", "avatar_url": null, "created_at": "2026-11-03T13:01:55.382Z", "senha_hash": "$2a$10$dCyVR4qjzK.AYsPJ8hTRcOvBQ.H7HFQT6TreGZRUYe4j2g8KLsIAq", "updated_at": "2026-11-03T13:01:55.382Z", "pode_atender": false, "trocar_senha": true, "perfil_codigo": "colaborador", "telefone_ramal": null}	{"id": "6b745987-33c1-456b-b7ce-a814a9e69811", "re": "luisgabriel", "nome": "LUIS GABRIEL CARRILHO", "ativo": true, "cargo": "", "email": "", "login": "luisgabriel", "updated_at": "2026-11-03T18:32:57.142Z", "pode_atender": true, "trocar_senha": true}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 15:32:57.185136-03
8f620e8d-e0e5-46e1-b2a2-957cfde6e408	bb70d913-9e9e-48a1-b07b-a744998f601a	edicao_usuario	usuarios	0079b8d6-92c6-4f92-85ff-1f424d8f2f23	{"id": "0079b8d6-92c6-4f92-85ff-1f424d8f2f23", "re": "samuels", "nome": "SAMUEL OLIVEIRA DA SILVEIRA", "ativo": true, "cargo": "", "email": "", "login": "samuels", "setor_id": "f4ee0157-8f78-471d-a44d-ab8303dde0a0", "perfil_id": "514da07c-6a7f-49cd-a222-b75f0f7cb62a", "avatar_url": null, "created_at": "2026-11-03T13:01:55.382Z", "senha_hash": "$2a$10$8D0G79.PeFzZpUMzJyixD.HHMyjxHVtuo.upqVPtSuuhghtigJSxe", "updated_at": "2026-11-03T18:32:14.541Z", "pode_atender": false, "trocar_senha": true, "perfil_codigo": "gestor", "telefone_ramal": null}	{"id": "0079b8d6-92c6-4f92-85ff-1f424d8f2f23", "re": "samuels", "nome": "SAMUEL OLIVEIRA DA SILVEIRA", "ativo": true, "cargo": "", "email": "", "login": "samuels", "updated_at": "2026-11-03T18:33:07.181Z", "pode_atender": false, "trocar_senha": true}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 15:33:07.182743-03
167336cd-b74b-4be0-bdbb-8379e8e797bd	bb70d913-9e9e-48a1-b07b-a744998f601a	edicao_usuario	usuarios	ce95df51-b889-4ee2-9737-21652d93c1cc	{"id": "ce95df51-b889-4ee2-9737-21652d93c1cc", "re": "12300", "nome": "JOHN LENNON DE SOUZA MAGALHAES", "ativo": true, "cargo": "COORDENADOR ADMINISTRATIVO", "email": "", "login": "johnlennon", "setor_id": "f4ee0157-8f78-471d-a44d-ab8303dde0a0", "perfil_id": "514da07c-6a7f-49cd-a222-b75f0f7cb62a", "avatar_url": null, "created_at": "2026-11-03T13:01:55.382Z", "senha_hash": "$2a$10$HcM7eAmKZlfewK8jDa4qBeZHXy6RxQENl8D4PwE/nXufLXYJPVnO6", "updated_at": "2026-11-03T18:31:04.434Z", "pode_atender": true, "trocar_senha": true, "perfil_codigo": "gestor", "telefone_ramal": null}	{"id": "ce95df51-b889-4ee2-9737-21652d93c1cc", "re": "12300", "nome": "JOHN LENNON DE SOUZA MAGALHAES", "ativo": true, "cargo": "COORDENADOR ADMINISTRATIVO", "email": "", "login": "johnlennon", "updated_at": "2026-11-03T18:33:17.539Z", "pode_atender": true, "trocar_senha": true}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 15:33:17.540573-03
5fdda8ed-c2a1-42a8-b7dd-eb754f0054cd	7cfc09d5-3655-4260-b2a0-1cb90b881a88	login_sucesso	usuarios	7cfc09d5-3655-4260-b2a0-1cb90b881a88	\N	{"login": "leandrooliveira"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 15:33:56.900783-03
d763578e-b731-4a40-a14d-0aa3786bcbef	7cfc09d5-3655-4260-b2a0-1cb90b881a88	alteracao_senha	usuarios	7cfc09d5-3655-4260-b2a0-1cb90b881a88	\N	\N	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 15:34:08.615135-03
0e8d72e0-203c-420c-81c4-33298d9a35d0	7cfc09d5-3655-4260-b2a0-1cb90b881a88	login_sucesso	usuarios	7cfc09d5-3655-4260-b2a0-1cb90b881a88	\N	{"login": "leandrooliveira"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 15:34:22.197793-03
566edf4a-8605-4343-a223-d0a0bab3fd5f	7cfc09d5-3655-4260-b2a0-1cb90b881a88	login_sucesso	usuarios	7cfc09d5-3655-4260-b2a0-1cb90b881a88	\N	{"login": "leandrooliveira"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 15:35:27.074983-03
bc0fca79-5cea-4744-bf06-1011070b672e	7cfc09d5-3655-4260-b2a0-1cb90b881a88	abertura_chamado	chamados	574403d9-bfa1-4ed4-a5c7-ae2907793fad	\N	{"grupo_id": "6b69b5e5-c3db-4340-8feb-ddd5673ea1b7", "categoria": "software", "protocolo": "SC-202611-1007"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 15:39:17.183862-03
4b7448ed-b99b-4486-9e47-a1b24953adb0	7cfc09d5-3655-4260-b2a0-1cb90b881a88	abertura_chamado	chamados	20f5ab36-fe05-4562-889f-257dba25025a	\N	{"grupo_id": "6b69b5e5-c3db-4340-8feb-ddd5673ea1b7", "categoria": "hardware-rede", "protocolo": "SC-202611-1008"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 15:40:04.890934-03
d52ee1bf-32bf-4483-8c00-2b5da91af807	7cfc09d5-3655-4260-b2a0-1cb90b881a88	abertura_chamado	chamados	7565f941-43b0-4793-8590-af4bfeae8163	\N	{"grupo_id": "6b69b5e5-c3db-4340-8feb-ddd5673ea1b7", "categoria": "solicitar-login", "protocolo": "SC-202611-1009"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 15:40:53.241298-03
4ea3bed5-6acc-4748-9d13-b43f20009bba	7cfc09d5-3655-4260-b2a0-1cb90b881a88	abertura_chamado	chamados	c2b331a6-3a95-4485-abb1-d3a83649fff0	\N	{"grupo_id": "f2f142a8-f1fb-479d-b160-48bb9d989910", "categoria": "marketing", "protocolo": "SC-202611-1014"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 15:46:07.990067-03
08ded643-7ab9-4c81-84fe-6a6dbb9476de	7cfc09d5-3655-4260-b2a0-1cb90b881a88	abertura_chamado	chamados	e5866235-6a3c-4c00-beda-e8d097abfe97	\N	{"grupo_id": "d96f9cd3-cea6-44ad-ae56-13d1ba0b2e56", "categoria": "manutencao", "protocolo": "SC-202611-1015"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 15:46:41.900426-03
33ee5cb0-735f-49d7-94c0-eacace9e5eb4	\N	login_falha	usuarios	\N	\N	{"login": "MAICONS", "motivo": "Usuário não encontrado"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 15:49:38.945097-03
7d82764f-589c-49c3-a3ca-d01b8bcb61a3	\N	login_falha	usuarios	\N	\N	{"login": "MAICONS", "motivo": "Usuário não encontrado"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 15:49:42.875257-03
5d94c762-4bf6-4d34-8464-96115ceab433	\N	login_falha	usuarios	\N	\N	{"login": "MAICONS", "motivo": "Usuário não encontrado"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 15:49:48.715235-03
23416eab-7a6a-4e59-a167-63610b390d01	bb70d913-9e9e-48a1-b07b-a744998f601a	login_sucesso	usuarios	bb70d913-9e9e-48a1-b07b-a744998f601a	\N	{"login": "master.admin"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 15:50:02.099861-03
4e545aea-8d85-4048-8af4-7a3b28208711	bb70d913-9e9e-48a1-b07b-a744998f601a	edicao_usuario	usuarios	e1eaa64d-b091-414e-ac53-f442f7170db3	{"id": "e1eaa64d-b091-414e-ac53-f442f7170db3", "re": "10974", "nome": "Maicon Spitzer", "ativo": true, "cargo": "Analista de Desenvolvimento", "email": "maicon@santacasadepelotas.com.br", "login": "maiconspitzer", "setor_id": "8ffbf951-0c8b-4299-aba8-04c5ec226db5", "perfil_id": "384a9efb-4181-4949-b5e7-ada7d10d85d5", "avatar_url": null, "created_at": "2026-10-26T11:31:24.562Z", "senha_hash": "$2a$10$tJSftPPDL.h4AxusLdraZuG2iQY0Cyfuz6.Y3X4FHB7xnrX/BGQ6i", "updated_at": "2026-11-03T13:58:05.288Z", "pode_atender": true, "trocar_senha": false, "perfil_codigo": "tecnico", "telefone_ramal": null}	{"id": "e1eaa64d-b091-414e-ac53-f442f7170db3", "re": "10974", "nome": "Maicon Spitzer", "ativo": true, "cargo": "Analista de Desenvolvimento", "email": "maicon@santacasadepelotas.com.br", "login": "maicons", "updated_at": "2026-11-03T18:50:17.943Z", "pode_atender": true, "trocar_senha": false}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 15:50:17.945423-03
4667d178-6ec1-477d-b75a-c7527a1433a3	e1eaa64d-b091-414e-ac53-f442f7170db3	login_falha	usuarios	e1eaa64d-b091-414e-ac53-f442f7170db3	\N	{"login": "maicons", "motivo": "Senha incorreta"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 15:50:25.246544-03
ccc2b057-0134-41fa-8069-fc9119489ee2	e1eaa64d-b091-414e-ac53-f442f7170db3	login_falha	usuarios	e1eaa64d-b091-414e-ac53-f442f7170db3	\N	{"login": "maicons", "motivo": "Senha incorreta"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 15:50:31.16226-03
aff12fad-1df4-49ff-8222-c29b9a1839e6	bb70d913-9e9e-48a1-b07b-a744998f601a	login_sucesso	usuarios	bb70d913-9e9e-48a1-b07b-a744998f601a	\N	{"login": "master.admin"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 15:50:41.051425-03
8c85c6e9-33c9-4ace-8fdf-4420311f5296	bb70d913-9e9e-48a1-b07b-a744998f601a	edicao_usuario	usuarios	e1eaa64d-b091-414e-ac53-f442f7170db3	{"id": "e1eaa64d-b091-414e-ac53-f442f7170db3", "re": "10974", "nome": "Maicon Spitzer", "ativo": true, "cargo": "Analista de Desenvolvimento", "email": "maicon@santacasadepelotas.com.br", "login": "maicons", "setor_id": "8ffbf951-0c8b-4299-aba8-04c5ec226db5", "perfil_id": "384a9efb-4181-4949-b5e7-ada7d10d85d5", "avatar_url": null, "created_at": "2026-10-26T11:31:24.562Z", "senha_hash": "$2a$10$tJSftPPDL.h4AxusLdraZuG2iQY0Cyfuz6.Y3X4FHB7xnrX/BGQ6i", "updated_at": "2026-11-03T18:50:17.943Z", "pode_atender": true, "trocar_senha": false, "perfil_codigo": "tecnico", "telefone_ramal": null}	{"id": "e1eaa64d-b091-414e-ac53-f442f7170db3", "re": "10974", "nome": "Maicon Spitzer", "ativo": true, "cargo": "Analista de Desenvolvimento", "email": "maicon@santacasadepelotas.com.br", "login": "maicons", "updated_at": "2026-11-03T18:51:03.303Z", "pode_atender": true, "trocar_senha": false}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 15:51:03.306888-03
28d22e4c-dcdd-4dd8-ba3c-ea95afab8c0d	e1eaa64d-b091-414e-ac53-f442f7170db3	login_sucesso	usuarios	e1eaa64d-b091-414e-ac53-f442f7170db3	\N	{"login": "maicons"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-03 15:51:09.849178-03
023bca05-30df-4686-b9cc-eb5c6b86cb5f	bb70d913-9e9e-48a1-b07b-a744998f601a	abertura_chamado	chamados	b5184b2e-0e9d-46d3-993f-06fdaacd985f	\N	{"grupo_id": "6b69b5e5-c3db-4340-8feb-ddd5673ea1b7", "categoria": "relatorio", "protocolo": "SC-202611-1018"}	127.0.0.1	node	2026-11-03 16:35:00.177627-03
46e66f67-dff4-4c35-a8d2-ecf5b331b48e	bb70d913-9e9e-48a1-b07b-a744998f601a	abertura_chamado	chamados	2fc63a40-4f1b-4477-b847-63737376c3a0	\N	{"grupo_id": "6b69b5e5-c3db-4340-8feb-ddd5673ea1b7", "categoria": "novo-programa", "protocolo": "SC-202611-1019"}	127.0.0.1	node	2026-11-03 16:35:00.217599-03
8d1bc8ff-f4c4-48c6-abcc-6a25474275f1	bb70d913-9e9e-48a1-b07b-a744998f601a	abertura_chamado	chamados	83320132-0309-40ab-8db5-43c2b55e0f4e	\N	{"grupo_id": "f2f142a8-f1fb-479d-b160-48bb9d989910", "categoria": "marketing", "protocolo": "SC-202611-1020"}	127.0.0.1	node	2026-11-03 16:35:00.235348-03
12180334-ab82-480a-98b0-118111e498dc	bb70d913-9e9e-48a1-b07b-a744998f601a	abertura_chamado	chamados	a4ff62fe-8154-4c0a-bfdc-7f3b380dd149	\N	{"grupo_id": "d96f9cd3-cea6-44ad-ae56-13d1ba0b2e56", "categoria": "manutencao", "protocolo": "SC-202611-1021"}	127.0.0.1	node	2026-11-03 16:35:00.249732-03
9157479b-8eb8-4c7d-a40e-0a7f4f7a4791	bb70d913-9e9e-48a1-b07b-a744998f601a	abertura_chamado	chamados	ad32a346-a0f1-4113-91c9-f0948fa7ed1b	\N	{"grupo_id": "6b69b5e5-c3db-4340-8feb-ddd5673ea1b7", "categoria": "relatorio", "protocolo": "SC-202611-1024"}	127.0.0.1	node	2026-11-03 16:37:07.021774-03
ff528dfc-598c-4aeb-84d9-1b077b183f5b	bb70d913-9e9e-48a1-b07b-a744998f601a	abertura_chamado	chamados	419faaae-f0e0-474a-914c-60fc2ff5174a	\N	{"grupo_id": "6b69b5e5-c3db-4340-8feb-ddd5673ea1b7", "categoria": "novo-programa", "protocolo": "SC-202611-1025"}	127.0.0.1	node	2026-11-03 16:37:07.060415-03
0907c354-26a2-4673-a28d-786008c7e5cb	bb70d913-9e9e-48a1-b07b-a744998f601a	abertura_chamado	chamados	e1a19014-e355-46da-a5c1-aaa5c378fe71	\N	{"grupo_id": "f2f142a8-f1fb-479d-b160-48bb9d989910", "categoria": "marketing", "protocolo": "SC-202611-1026"}	127.0.0.1	node	2026-11-03 16:37:07.073582-03
a95a32fa-ae0a-461e-aaae-171aabf9ea8a	bb70d913-9e9e-48a1-b07b-a744998f601a	abertura_chamado	chamados	90add57b-3949-4a3c-9f67-e890a51b6876	\N	{"grupo_id": "d96f9cd3-cea6-44ad-ae56-13d1ba0b2e56", "categoria": "manutencao", "protocolo": "SC-202611-1027"}	127.0.0.1	node	2026-11-03 16:37:07.087848-03
455867af-6e6f-4341-89cd-7988051f3a9b	bb70d913-9e9e-48a1-b07b-a744998f601a	abertura_chamado	chamados	51ee75f4-f4dc-4712-b854-d4e9d6216b2d	\N	{"grupo_id": "6b69b5e5-c3db-4340-8feb-ddd5673ea1b7", "categoria": "relatorio", "protocolo": "SC-202611-1030"}	127.0.0.1	node	2026-11-03 16:37:29.416864-03
5807b262-012f-4539-bb49-2f72f059c114	bb70d913-9e9e-48a1-b07b-a744998f601a	abertura_chamado	chamados	782500c9-a610-484c-97bb-05f9b9b52da5	\N	{"grupo_id": "6b69b5e5-c3db-4340-8feb-ddd5673ea1b7", "categoria": "novo-programa", "protocolo": "SC-202611-1031"}	127.0.0.1	node	2026-11-03 16:37:29.452399-03
be140c06-a950-4632-ac30-3e3add566b10	bb70d913-9e9e-48a1-b07b-a744998f601a	abertura_chamado	chamados	2e07b034-dd18-47b3-a39f-8fdfc63a33e6	\N	{"grupo_id": "f2f142a8-f1fb-479d-b160-48bb9d989910", "categoria": "marketing", "protocolo": "SC-202611-1032"}	127.0.0.1	node	2026-11-03 16:37:29.46745-03
3b4df112-47ea-41a1-9a79-c2f97e5f9599	bb70d913-9e9e-48a1-b07b-a744998f601a	abertura_chamado	chamados	b57b4248-a7c1-4594-b0a1-b943b2cca413	\N	{"grupo_id": "d96f9cd3-cea6-44ad-ae56-13d1ba0b2e56", "categoria": "manutencao", "protocolo": "SC-202611-1033"}	127.0.0.1	node	2026-11-03 16:37:29.482635-03
94fa742f-62b0-442b-b536-ea8f19a59f85	bb70d913-9e9e-48a1-b07b-a744998f601a	abertura_chamado	chamados	4b752d19-8649-4fcf-931e-4a4eec159f32	\N	{"grupo_id": "6b69b5e5-c3db-4340-8feb-ddd5673ea1b7", "categoria": "software", "protocolo": "SC-202611-1034"}	127.0.0.1	node	2026-11-03 16:37:29.531007-03
65c984f9-3c08-49a0-9a57-eacc26341ba1	bb70d913-9e9e-48a1-b07b-a744998f601a	abertura_chamado	chamados	f4d66d21-39b1-494f-b289-e6dc10da95be	\N	{"grupo_id": "6b69b5e5-c3db-4340-8feb-ddd5673ea1b7", "categoria": "solicitar-login", "protocolo": "SC-202611-1035"}	127.0.0.1	node	2026-11-03 16:37:29.542894-03
c81a2932-779f-40b8-9d18-6c81c73bc5f5	3de5a022-11b4-414d-92b0-9157e56abd52	abertura_chamado	chamados	c64b0635-882d-473f-bc31-d6d9435f220b	\N	{"grupo_id": "f2f142a8-f1fb-479d-b160-48bb9d989910", "categoria": "marketing", "protocolo": "SC-202611-1036"}	127.0.0.1	Desconhecido	2026-11-04 11:30:59.257873-03
bba1a27d-e79b-4a04-88de-1962b4cae7d4	3de5a022-11b4-414d-92b0-9157e56abd52	abertura_chamado	chamados	94086899-2589-4d30-8de5-cba01cb748d6	\N	{"grupo_id": "f2f142a8-f1fb-479d-b160-48bb9d989910", "categoria": "marketing", "protocolo": "SC-202611-1037"}	127.0.0.1	Desconhecido	2026-11-04 11:30:59.40157-03
7ee7388e-62f4-4f29-b972-a80ca853330f	3de5a022-11b4-414d-92b0-9157e56abd52	abertura_chamado	chamados	c114a70b-f0cd-4fcd-90ab-0bda39839390	\N	{"grupo_id": "f2f142a8-f1fb-479d-b160-48bb9d989910", "categoria": "marketing", "protocolo": "SC-202611-1038"}	127.0.0.1	Desconhecido	2026-11-04 11:30:59.425612-03
ee0aaa19-1eb0-42be-9bb0-a9a61939f3f0	3de5a022-11b4-414d-92b0-9157e56abd52	abertura_chamado	chamados	45b0d382-1736-4a0d-ab9e-bfa3edceb12c	\N	{"grupo_id": "6b69b5e5-c3db-4340-8feb-ddd5673ea1b7", "categoria": "software", "protocolo": "SC-202611-1039"}	127.0.0.1	Desconhecido	2026-11-04 11:30:59.502736-03
b8c2c9c3-2767-4a50-8521-03a65c556165	3de5a022-11b4-414d-92b0-9157e56abd52	abertura_chamado	chamados	dbae17cc-71e4-4206-845c-5286913aa4fb	\N	{"grupo_id": "6b69b5e5-c3db-4340-8feb-ddd5673ea1b7", "categoria": "solicitar-login", "protocolo": "SC-202611-1040"}	127.0.0.1	Desconhecido	2026-11-04 11:30:59.515553-03
270de96a-c7ac-4f5f-b4e7-20961befe058	3de5a022-11b4-414d-92b0-9157e56abd52	abertura_chamado	chamados	a799d127-2a86-45ed-9828-80365cf4f358	\N	{"grupo_id": "d96f9cd3-cea6-44ad-ae56-13d1ba0b2e56", "categoria": "manutencao", "protocolo": "SC-202611-1041"}	127.0.0.1	Desconhecido	2026-11-04 11:30:59.526401-03
b4bbb4df-dc44-426a-944b-27b78c507ed4	3de5a022-11b4-414d-92b0-9157e56abd52	abertura_chamado	chamados	c870ae27-fda3-4440-9318-447c456d8ac9	\N	{"grupo_id": "f2f142a8-f1fb-479d-b160-48bb9d989910", "categoria": "marketing", "protocolo": "SC-202611-1042"}	127.0.0.1	Desconhecido	2026-11-04 11:33:24.013891-03
b2dc047b-777c-4514-9c79-abc8372d4c6b	3de5a022-11b4-414d-92b0-9157e56abd52	abertura_chamado	chamados	a05fd76d-68f6-4a52-b198-bd45e6c61337	\N	{"grupo_id": "f2f142a8-f1fb-479d-b160-48bb9d989910", "categoria": "marketing", "protocolo": "SC-202611-1043"}	127.0.0.1	Desconhecido	2026-11-04 11:33:24.117543-03
029b8c08-e6eb-45c8-8f5e-757d1d6b5445	3de5a022-11b4-414d-92b0-9157e56abd52	abertura_chamado	chamados	b0bbf4c6-80e9-4a9a-bf68-66ccd1556a57	\N	{"grupo_id": "f2f142a8-f1fb-479d-b160-48bb9d989910", "categoria": "marketing", "protocolo": "SC-202611-1044"}	127.0.0.1	Desconhecido	2026-11-04 11:33:24.13765-03
737f141e-b210-4032-a273-3dab2b8ef528	3de5a022-11b4-414d-92b0-9157e56abd52	abertura_chamado	chamados	57b56e30-837a-4963-a007-4ab28fff2511	\N	{"grupo_id": "6b69b5e5-c3db-4340-8feb-ddd5673ea1b7", "categoria": "software", "protocolo": "SC-202611-1045"}	127.0.0.1	Desconhecido	2026-11-04 11:33:24.199373-03
724ffc14-372c-46e3-b828-fa796d480f2b	3de5a022-11b4-414d-92b0-9157e56abd52	abertura_chamado	chamados	4d962633-3fc1-45c7-87b8-dae11625c5db	\N	{"grupo_id": "6b69b5e5-c3db-4340-8feb-ddd5673ea1b7", "categoria": "solicitar-login", "protocolo": "SC-202611-1046"}	127.0.0.1	Desconhecido	2026-11-04 11:33:24.210947-03
21ba42b5-66fc-4a3f-b789-c8450d14d124	3de5a022-11b4-414d-92b0-9157e56abd52	abertura_chamado	chamados	d5b5d921-3af1-42ac-aecc-721147007ced	\N	{"grupo_id": "d96f9cd3-cea6-44ad-ae56-13d1ba0b2e56", "categoria": "manutencao", "protocolo": "SC-202611-1047"}	127.0.0.1	Desconhecido	2026-11-04 11:33:24.221572-03
a4055053-9a20-406f-a6dc-4e06ff291f61	3de5a022-11b4-414d-92b0-9157e56abd52	abertura_chamado	chamados	2178dc19-e417-4456-8a80-436c8cf8fe33	\N	{"grupo_id": "f2f142a8-f1fb-479d-b160-48bb9d989910", "categoria": "marketing", "protocolo": "SC-202611-1048"}	127.0.0.1	Desconhecido	2026-11-04 11:34:01.62816-03
79ff4b39-be33-45c4-941c-f8658efd53fa	3de5a022-11b4-414d-92b0-9157e56abd52	abertura_chamado	chamados	29ac690e-74b3-4f42-8e8d-eb513bcaceb0	\N	{"grupo_id": "f2f142a8-f1fb-479d-b160-48bb9d989910", "categoria": "marketing", "protocolo": "SC-202611-1049"}	127.0.0.1	Desconhecido	2026-11-04 11:34:01.749061-03
f3901727-efbc-4973-8496-cfef1dc070f3	3de5a022-11b4-414d-92b0-9157e56abd52	abertura_chamado	chamados	d8deb138-3035-4b8e-930e-eb4977eabe5d	\N	{"grupo_id": "f2f142a8-f1fb-479d-b160-48bb9d989910", "categoria": "marketing", "protocolo": "SC-202611-1050"}	127.0.0.1	Desconhecido	2026-11-04 11:34:01.768582-03
56e34e3c-8065-461c-8c57-a35ac29210a3	3de5a022-11b4-414d-92b0-9157e56abd52	abertura_chamado	chamados	ba62b315-c3bd-47fd-9c6e-634729c3ae00	\N	{"grupo_id": "6b69b5e5-c3db-4340-8feb-ddd5673ea1b7", "categoria": "software", "protocolo": "SC-202611-1051"}	127.0.0.1	Desconhecido	2026-11-04 11:34:01.843059-03
55e2e5ff-7323-45e4-b0b5-ae42528fa732	3de5a022-11b4-414d-92b0-9157e56abd52	abertura_chamado	chamados	080b4ed3-e9d1-4f2a-89a5-1768c3d63434	\N	{"grupo_id": "6b69b5e5-c3db-4340-8feb-ddd5673ea1b7", "categoria": "solicitar-login", "protocolo": "SC-202611-1052"}	127.0.0.1	Desconhecido	2026-11-04 11:34:01.857683-03
2035b09d-6a75-4056-a19c-78386b60462e	3de5a022-11b4-414d-92b0-9157e56abd52	abertura_chamado	chamados	dda93b06-91c5-432a-b527-49157e68c09a	\N	{"grupo_id": "d96f9cd3-cea6-44ad-ae56-13d1ba0b2e56", "categoria": "manutencao", "protocolo": "SC-202611-1053"}	127.0.0.1	Desconhecido	2026-11-04 11:34:01.869627-03
04fd5891-b83e-4239-82b7-07fe426bb3e7	3de5a022-11b4-414d-92b0-9157e56abd52	abertura_chamado	chamados	bd07b19f-b1f5-4806-bd26-5a4217afac4e	\N	{"grupo_id": "f2f142a8-f1fb-479d-b160-48bb9d989910", "categoria": "marketing", "protocolo": "SC-202611-1054"}	127.0.0.1	Desconhecido	2026-11-04 11:35:14.695451-03
0beb9e97-9c51-438f-b644-2979b649136b	3de5a022-11b4-414d-92b0-9157e56abd52	abertura_chamado	chamados	6c803295-b079-4246-8192-0fc3e575e2df	\N	{"grupo_id": "f2f142a8-f1fb-479d-b160-48bb9d989910", "categoria": "marketing", "protocolo": "SC-202611-1055"}	127.0.0.1	Desconhecido	2026-11-04 11:35:14.834861-03
85b39560-4462-40a0-8822-65c6d48ab1ff	3de5a022-11b4-414d-92b0-9157e56abd52	abertura_chamado	chamados	7fd9dfaa-40f6-47e4-8a0c-d6abeec27e1e	\N	{"grupo_id": "f2f142a8-f1fb-479d-b160-48bb9d989910", "categoria": "marketing", "protocolo": "SC-202611-1056"}	127.0.0.1	Desconhecido	2026-11-04 11:35:14.860812-03
bfff8f6c-a014-435a-a82c-3d0e204aa4bc	3de5a022-11b4-414d-92b0-9157e56abd52	abertura_chamado	chamados	e7ee80ea-4008-4142-bdf7-d87c95aef65d	\N	{"grupo_id": "6b69b5e5-c3db-4340-8feb-ddd5673ea1b7", "categoria": "software", "protocolo": "SC-202611-1057"}	127.0.0.1	Desconhecido	2026-11-04 11:35:14.951459-03
6e69cf0d-572f-4a52-ac3b-6f6d70c2fd10	3de5a022-11b4-414d-92b0-9157e56abd52	abertura_chamado	chamados	8dc68c80-0693-4fe9-9d68-7d707e5b1555	\N	{"grupo_id": "6b69b5e5-c3db-4340-8feb-ddd5673ea1b7", "categoria": "solicitar-login", "protocolo": "SC-202611-1058"}	127.0.0.1	Desconhecido	2026-11-04 11:35:14.965159-03
4f7935de-9de1-493c-9a18-58ac1ee8ae99	3de5a022-11b4-414d-92b0-9157e56abd52	abertura_chamado	chamados	3454b7b9-deb9-4433-abc8-9057a9a17935	\N	{"grupo_id": "d96f9cd3-cea6-44ad-ae56-13d1ba0b2e56", "categoria": "manutencao", "protocolo": "SC-202611-1059"}	127.0.0.1	Desconhecido	2026-11-04 11:35:14.977232-03
f124690b-99d5-4fc8-a494-8ae0ab5e3906	bb70d913-9e9e-48a1-b07b-a744998f601a	login_sucesso	usuarios	bb70d913-9e9e-48a1-b07b-a744998f601a	\N	{"login": "master.admin"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-04 11:37:49.264101-03
a795e475-e0aa-440f-8f88-0a1577b39273	bb70d913-9e9e-48a1-b07b-a744998f601a	criacao_opcao_formulario	opcoes_campo_formulario	d68b73db-655d-43e8-9789-4f6a38548886	\N	{"nome": "Sistema Teste Automação 1793804749403", "ativo": true, "ordem": 50, "campo_id": "603f10e0-824a-4c1d-bc5b-8af4ac3b286c"}	127.0.0.1	Desconhecido	2026-11-04 12:05:49.414309-03
d2171bbf-a976-4aac-94c4-c703e47fa071	bb70d913-9e9e-48a1-b07b-a744998f601a	atualizacao_opcao_formulario	opcoes_campo_formulario	d68b73db-655d-43e8-9789-4f6a38548886	{"id": "d68b73db-655d-43e8-9789-4f6a38548886", "nome": "Sistema Teste Automação 1793804749403", "ativo": true, "ordem": 50, "campo_id": "603f10e0-824a-4c1d-bc5b-8af4ac3b286c", "created_at": "2026-11-04T15:05:49.411Z", "updated_at": "2026-11-04T15:05:49.411Z"}	{"id": "d68b73db-655d-43e8-9789-4f6a38548886", "nome": "Sistema Teste Automação 1793804749403 Editado", "ativo": true, "ordem": 25, "campo_id": "603f10e0-824a-4c1d-bc5b-8af4ac3b286c", "created_at": "2026-11-04T15:05:49.411Z", "updated_at": "2026-11-04T15:05:49.429Z"}	127.0.0.1	Desconhecido	2026-11-04 12:05:49.431523-03
1ab5be01-d2fb-4363-ad02-e836a578c3a1	bb70d913-9e9e-48a1-b07b-a744998f601a	atualizacao_opcao_formulario	opcoes_campo_formulario	d68b73db-655d-43e8-9789-4f6a38548886	{"id": "d68b73db-655d-43e8-9789-4f6a38548886", "nome": "Sistema Teste Automação 1793804749403 Editado", "ativo": true, "ordem": 25, "campo_id": "603f10e0-824a-4c1d-bc5b-8af4ac3b286c", "created_at": "2026-11-04T15:05:49.411Z", "updated_at": "2026-11-04T15:05:49.429Z"}	{"id": "d68b73db-655d-43e8-9789-4f6a38548886", "nome": "Sistema Teste Automação 1793804749403 Editado", "ativo": false, "ordem": 25, "campo_id": "603f10e0-824a-4c1d-bc5b-8af4ac3b286c", "created_at": "2026-11-04T15:05:49.411Z", "updated_at": "2026-11-04T15:05:49.437Z"}	127.0.0.1	Desconhecido	2026-11-04 12:05:49.438475-03
9e8cce23-15e0-4ee4-bee5-8d7f7a8ef023	3de5a022-11b4-414d-92b0-9157e56abd52	abertura_chamado	chamados	5f2f35e3-e397-40f4-a132-c7490f2bc5a8	\N	{"grupo_id": "6b69b5e5-c3db-4340-8feb-ddd5673ea1b7", "categoria": "software", "protocolo": "SC-202611-1060"}	127.0.0.1	Desconhecido	2026-11-04 12:05:49.469265-03
76b9d108-adb5-49fb-81c9-674a80b144bf	bb70d913-9e9e-48a1-b07b-a744998f601a	atualizacao_opcao_formulario	opcoes_campo_formulario	d68b73db-655d-43e8-9789-4f6a38548886	{"id": "d68b73db-655d-43e8-9789-4f6a38548886", "nome": "Sistema Teste Automação 1793804749403 Editado", "ativo": false, "ordem": 25, "campo_id": "603f10e0-824a-4c1d-bc5b-8af4ac3b286c", "created_at": "2026-11-04T15:05:49.411Z", "updated_at": "2026-11-04T15:05:49.437Z"}	{"id": "d68b73db-655d-43e8-9789-4f6a38548886", "nome": "Sistema Teste Automação 1793804749403 Editado", "ativo": true, "ordem": 25, "campo_id": "603f10e0-824a-4c1d-bc5b-8af4ac3b286c", "created_at": "2026-11-04T15:05:49.411Z", "updated_at": "2026-11-04T15:05:49.476Z"}	127.0.0.1	Desconhecido	2026-11-04 12:05:49.47714-03
7887c0e5-27c4-44c9-b013-8937e28ca845	3de5a022-11b4-414d-92b0-9157e56abd52	abertura_chamado	chamados	1327bb17-6855-48c4-b761-e86d63d49f27	\N	{"grupo_id": "6b69b5e5-c3db-4340-8feb-ddd5673ea1b7", "categoria": "software", "protocolo": "SC-202611-1061"}	127.0.0.1	Desconhecido	2026-11-04 12:05:49.491331-03
d68e9212-a13e-478a-adc0-9743db7224e6	bb70d913-9e9e-48a1-b07b-a744998f601a	atualizacao_opcao_formulario	opcoes_campo_formulario	d68b73db-655d-43e8-9789-4f6a38548886	{"id": "d68b73db-655d-43e8-9789-4f6a38548886", "nome": "Sistema Teste Automação 1793804749403 Editado", "ativo": true, "ordem": 25, "campo_id": "603f10e0-824a-4c1d-bc5b-8af4ac3b286c", "created_at": "2026-11-04T15:05:49.411Z", "updated_at": "2026-11-04T15:05:49.476Z"}	{"id": "d68b73db-655d-43e8-9789-4f6a38548886", "nome": "Sistema Teste Automação 1793804749403 Editado", "ativo": false, "ordem": 25, "campo_id": "603f10e0-824a-4c1d-bc5b-8af4ac3b286c", "created_at": "2026-11-04T15:05:49.411Z", "updated_at": "2026-11-04T15:05:49.495Z"}	127.0.0.1	Desconhecido	2026-11-04 12:05:49.496712-03
e0f756bb-9f79-41db-aecc-43bad63ebea5	bb70d913-9e9e-48a1-b07b-a744998f601a	exclusao_opcao_formulario	opcoes_campo_formulario	d68b73db-655d-43e8-9789-4f6a38548886	{"id": "d68b73db-655d-43e8-9789-4f6a38548886", "nome": "Sistema Teste Automação 1793804749403 Editado", "ativo": false, "ordem": 25, "campo_id": "603f10e0-824a-4c1d-bc5b-8af4ac3b286c", "created_at": "2026-11-04T15:05:49.411Z", "nome_campo": "sistema_problema", "updated_at": "2026-11-04T15:05:49.495Z"}	\N	127.0.0.1	Desconhecido	2026-11-04 12:05:49.510762-03
854662da-6da9-4cd5-97f0-e2ba2f58f166	3de5a022-11b4-414d-92b0-9157e56abd52	abertura_chamado	chamados	de32ae72-d088-4912-9c43-4e453b87d15f	\N	{"grupo_id": "6b69b5e5-c3db-4340-8feb-ddd5673ea1b7", "categoria": "software", "protocolo": "SC-202611-1062"}	127.0.0.1	Desconhecido	2026-11-04 12:05:49.520357-03
f941f5b6-bfd1-483e-aa97-709710e05898	bb70d913-9e9e-48a1-b07b-a744998f601a	criacao_opcao_formulario	opcoes_campo_formulario	17d27bec-f82e-4431-b78a-a50b3498a2b1	\N	{"nome": "Equipamento Temp 1793804749525", "ativo": true, "ordem": 99, "campo_id": "19ccbe4e-d9c2-4cdb-9192-eb1b0a790aa5"}	127.0.0.1	Desconhecido	2026-11-04 12:05:49.529683-03
89c725fb-a2ca-41b7-bb5c-52d8a2f58179	bb70d913-9e9e-48a1-b07b-a744998f601a	exclusao_opcao_formulario	opcoes_campo_formulario	17d27bec-f82e-4431-b78a-a50b3498a2b1	{"id": "17d27bec-f82e-4431-b78a-a50b3498a2b1", "nome": "Equipamento Temp 1793804749525", "ativo": true, "ordem": 99, "campo_id": "19ccbe4e-d9c2-4cdb-9192-eb1b0a790aa5", "created_at": "2026-11-04T15:05:49.528Z", "nome_campo": "tipo_equipamento", "updated_at": "2026-11-04T15:05:49.528Z"}	\N	127.0.0.1	Desconhecido	2026-11-04 12:05:49.534671-03
c0c73842-6fd0-47c1-aa95-972a69d8ea2f	bb70d913-9e9e-48a1-b07b-a744998f601a	criacao_opcao_formulario	opcoes_campo_formulario	0d2dc889-00e6-4404-bfb7-390a1cdb3c0e	\N	{"nome": "Sistema Teste Automação 1793804880184", "ativo": true, "ordem": 50, "campo_id": "603f10e0-824a-4c1d-bc5b-8af4ac3b286c"}	127.0.0.1	Desconhecido	2026-11-04 12:08:00.192639-03
bd8d60b0-78b5-4211-8e93-6da0239766eb	bb70d913-9e9e-48a1-b07b-a744998f601a	atualizacao_opcao_formulario	opcoes_campo_formulario	0d2dc889-00e6-4404-bfb7-390a1cdb3c0e	{"id": "0d2dc889-00e6-4404-bfb7-390a1cdb3c0e", "nome": "Sistema Teste Automação 1793804880184", "ativo": true, "ordem": 50, "campo_id": "603f10e0-824a-4c1d-bc5b-8af4ac3b286c", "created_at": "2026-11-04T15:08:00.190Z", "updated_at": "2026-11-04T15:08:00.190Z"}	{"id": "0d2dc889-00e6-4404-bfb7-390a1cdb3c0e", "nome": "Sistema Teste Automação 1793804880184 Editado", "ativo": true, "ordem": 25, "campo_id": "603f10e0-824a-4c1d-bc5b-8af4ac3b286c", "created_at": "2026-11-04T15:08:00.190Z", "updated_at": "2026-11-04T15:08:00.205Z"}	127.0.0.1	Desconhecido	2026-11-04 12:08:00.207191-03
d2117c56-ba17-4cd1-a011-1f936145b5c3	bb70d913-9e9e-48a1-b07b-a744998f601a	atualizacao_opcao_formulario	opcoes_campo_formulario	0d2dc889-00e6-4404-bfb7-390a1cdb3c0e	{"id": "0d2dc889-00e6-4404-bfb7-390a1cdb3c0e", "nome": "Sistema Teste Automação 1793804880184 Editado", "ativo": true, "ordem": 25, "campo_id": "603f10e0-824a-4c1d-bc5b-8af4ac3b286c", "created_at": "2026-11-04T15:08:00.190Z", "updated_at": "2026-11-04T15:08:00.205Z"}	{"id": "0d2dc889-00e6-4404-bfb7-390a1cdb3c0e", "nome": "Sistema Teste Automação 1793804880184 Editado", "ativo": false, "ordem": 25, "campo_id": "603f10e0-824a-4c1d-bc5b-8af4ac3b286c", "created_at": "2026-11-04T15:08:00.190Z", "updated_at": "2026-11-04T15:08:00.212Z"}	127.0.0.1	Desconhecido	2026-11-04 12:08:00.213386-03
381a3563-6f94-4f9f-b540-8c974031b1f3	bb70d913-9e9e-48a1-b07b-a744998f601a	atualizacao_opcao_formulario	opcoes_campo_formulario	0d2dc889-00e6-4404-bfb7-390a1cdb3c0e	{"id": "0d2dc889-00e6-4404-bfb7-390a1cdb3c0e", "nome": "Sistema Teste Automação 1793804880184 Editado", "ativo": false, "ordem": 25, "campo_id": "603f10e0-824a-4c1d-bc5b-8af4ac3b286c", "created_at": "2026-11-04T15:08:00.190Z", "updated_at": "2026-11-04T15:08:00.212Z"}	{"id": "0d2dc889-00e6-4404-bfb7-390a1cdb3c0e", "nome": "Sistema Teste Automação 1793804880184 Editado", "ativo": true, "ordem": 25, "campo_id": "603f10e0-824a-4c1d-bc5b-8af4ac3b286c", "created_at": "2026-11-04T15:08:00.190Z", "updated_at": "2026-11-04T15:08:00.232Z"}	127.0.0.1	Desconhecido	2026-11-04 12:08:00.233366-03
c266195b-2cc7-4ef7-ba4f-99a7d316105e	3de5a022-11b4-414d-92b0-9157e56abd52	abertura_chamado	chamados	6c806831-7bfa-49f1-8094-b110c2230a2e	\N	{"grupo_id": "6b69b5e5-c3db-4340-8feb-ddd5673ea1b7", "categoria": "software", "protocolo": "SC-202611-1063"}	127.0.0.1	Desconhecido	2026-11-04 12:08:00.254398-03
bd92f668-4316-4fcf-ac7d-15dafc1947ac	42014cfb-de9c-4181-abfa-4ef34b2f4465	abertura_chamado	chamados	31d6c13f-a2c4-41df-b20d-92fcf0f3e152	\N	{"grupo_id": "6b69b5e5-c3db-4340-8feb-ddd5673ea1b7", "categoria": "software", "protocolo": "SC-202611-1067"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-04 16:10:39.053064-03
9d483903-8cfc-434f-8c7e-86896b177681	bb70d913-9e9e-48a1-b07b-a744998f601a	atualizacao_opcao_formulario	opcoes_campo_formulario	0d2dc889-00e6-4404-bfb7-390a1cdb3c0e	{"id": "0d2dc889-00e6-4404-bfb7-390a1cdb3c0e", "nome": "Sistema Teste Automação 1793804880184 Editado", "ativo": true, "ordem": 25, "campo_id": "603f10e0-824a-4c1d-bc5b-8af4ac3b286c", "created_at": "2026-11-04T15:08:00.190Z", "updated_at": "2026-11-04T15:08:00.232Z"}	{"id": "0d2dc889-00e6-4404-bfb7-390a1cdb3c0e", "nome": "Sistema Teste Automação 1793804880184 Editado", "ativo": false, "ordem": 25, "campo_id": "603f10e0-824a-4c1d-bc5b-8af4ac3b286c", "created_at": "2026-11-04T15:08:00.190Z", "updated_at": "2026-11-04T15:08:00.260Z"}	127.0.0.1	Desconhecido	2026-11-04 12:08:00.26123-03
1959ef00-aaee-40f0-9267-43f31d4f0c27	3de5a022-11b4-414d-92b0-9157e56abd52	abertura_chamado	chamados	452d643b-61d4-42fb-8194-37e473e01f07	\N	{"grupo_id": "6b69b5e5-c3db-4340-8feb-ddd5673ea1b7", "categoria": "software", "protocolo": "SC-202611-1064"}	127.0.0.1	Desconhecido	2026-11-04 12:08:00.291869-03
42f5ddfa-485a-4048-a4cf-f28414484078	bb70d913-9e9e-48a1-b07b-a744998f601a	criacao_opcao_formulario	opcoes_campo_formulario	14797fe2-531e-4b39-82b3-82b4989102fc	\N	{"nome": "Equipamento Temp 1793804880296", "ativo": true, "ordem": 99, "campo_id": "19ccbe4e-d9c2-4cdb-9192-eb1b0a790aa5"}	127.0.0.1	Desconhecido	2026-11-04 12:08:00.301085-03
492b9a11-39b8-473b-8067-1ecf3a2e2020	bb70d913-9e9e-48a1-b07b-a744998f601a	exclusao_opcao_formulario	opcoes_campo_formulario	14797fe2-531e-4b39-82b3-82b4989102fc	{"id": "14797fe2-531e-4b39-82b3-82b4989102fc", "nome": "Equipamento Temp 1793804880296", "ativo": true, "ordem": 99, "campo_id": "19ccbe4e-d9c2-4cdb-9192-eb1b0a790aa5", "created_at": "2026-11-04T15:08:00.300Z", "nome_campo": "tipo_equipamento", "updated_at": "2026-11-04T15:08:00.300Z"}	\N	127.0.0.1	Desconhecido	2026-11-04 12:08:00.306015-03
8fada51e-9453-4bc4-a7c7-e934ef699dc8	bb70d913-9e9e-48a1-b07b-a744998f601a	login_sucesso	usuarios	bb70d913-9e9e-48a1-b07b-a744998f601a	\N	{"login": "master.admin"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-04 14:41:06.283031-03
9965b5bd-910b-4d15-ac36-f601a67a1390	bb70d913-9e9e-48a1-b07b-a744998f601a	edicao_setor	setores	8ffbf951-0c8b-4299-aba8-04c5ec226db5	{"id": "8ffbf951-0c8b-4299-aba8-04c5ec226db5", "nome": "TI - TECNOLOGIA DA INFORMACAO", "ativo": true, "sigla": "TI_TECNOLOGIA_DA_INFORMACAO", "created_at": "2026-11-03T14:38:13.644Z", "updated_at": "2026-11-03T14:38:13.644Z", "eh_setor_atendimento": true}	{"id": "8ffbf951-0c8b-4299-aba8-04c5ec226db5", "nome": "TI - TECNOLOGIA DA INFORMACAO", "ativo": true, "sigla": "TI_TECNOLOGIA_DA_INFORMACAO", "created_at": "2026-11-03T14:38:13.644Z", "updated_at": "2026-11-04T17:41:35.129Z", "eh_setor_atendimento": true}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-04 14:41:35.133145-03
a5049180-2f98-4fd4-9a3f-95ec8366924e	bb70d913-9e9e-48a1-b07b-a744998f601a	criacao_opcao_formulario	opcoes_campo_formulario	a0ba7c02-ce3d-4164-81e7-aa1fcd193095	\N	{"nome": "Sistema Especial 1793814693480", "ativo": true, "ordem": 10, "campo_id": "603f10e0-824a-4c1d-bc5b-8af4ac3b286c"}	127.0.0.1	Desconhecido	2026-11-04 14:51:33.527452-03
69ccfebc-8e2a-4829-a312-a94c7f5334c3	bb70d913-9e9e-48a1-b07b-a744998f601a	criacao_opcao_formulario	opcoes_campo_formulario	79f3fdab-566c-41d1-ae3a-b22a181011e4	\N	{"nome": "Equipamento Especial 1793814693539", "ativo": true, "ordem": 15, "campo_id": "19ccbe4e-d9c2-4cdb-9192-eb1b0a790aa5"}	127.0.0.1	Desconhecido	2026-11-04 14:51:33.545339-03
c0bfea1e-3c87-4295-bb47-350bb4a4daa9	bb70d913-9e9e-48a1-b07b-a744998f601a	atualizacao_opcao_formulario	opcoes_campo_formulario	a0ba7c02-ce3d-4164-81e7-aa1fcd193095	{"id": "a0ba7c02-ce3d-4164-81e7-aa1fcd193095", "nome": "Sistema Especial 1793814693480", "ativo": true, "ordem": 10, "campo_id": "603f10e0-824a-4c1d-bc5b-8af4ac3b286c", "created_at": "2026-11-04T17:51:33.488Z", "updated_at": "2026-11-04T17:51:33.488Z"}	{"id": "a0ba7c02-ce3d-4164-81e7-aa1fcd193095", "nome": "Sistema Especial 1793814693480 Alterado", "ativo": true, "ordem": 2, "campo_id": "603f10e0-824a-4c1d-bc5b-8af4ac3b286c", "created_at": "2026-11-04T17:51:33.488Z", "updated_at": "2026-11-04T17:51:33.559Z"}	127.0.0.1	Desconhecido	2026-11-04 14:51:33.560736-03
e9728d2b-b13d-4ea6-9f81-849daa19aaee	bb70d913-9e9e-48a1-b07b-a744998f601a	atualizacao_opcao_formulario	opcoes_campo_formulario	a0ba7c02-ce3d-4164-81e7-aa1fcd193095	{"id": "a0ba7c02-ce3d-4164-81e7-aa1fcd193095", "nome": "Sistema Especial 1793814693480 Alterado", "ativo": true, "ordem": 2, "campo_id": "603f10e0-824a-4c1d-bc5b-8af4ac3b286c", "created_at": "2026-11-04T17:51:33.488Z", "updated_at": "2026-11-04T17:51:33.559Z"}	{"id": "a0ba7c02-ce3d-4164-81e7-aa1fcd193095", "nome": "Sistema Especial 1793814693480 Alterado", "ativo": false, "ordem": 2, "campo_id": "603f10e0-824a-4c1d-bc5b-8af4ac3b286c", "created_at": "2026-11-04T17:51:33.488Z", "updated_at": "2026-11-04T17:51:33.566Z"}	127.0.0.1	Desconhecido	2026-11-04 14:51:33.567924-03
4845f55b-231e-409e-a71b-9892c6990a7a	bb70d913-9e9e-48a1-b07b-a744998f601a	atualizacao_opcao_formulario	opcoes_campo_formulario	a0ba7c02-ce3d-4164-81e7-aa1fcd193095	{"id": "a0ba7c02-ce3d-4164-81e7-aa1fcd193095", "nome": "Sistema Especial 1793814693480 Alterado", "ativo": false, "ordem": 2, "campo_id": "603f10e0-824a-4c1d-bc5b-8af4ac3b286c", "created_at": "2026-11-04T17:51:33.488Z", "updated_at": "2026-11-04T17:51:33.566Z"}	{"id": "a0ba7c02-ce3d-4164-81e7-aa1fcd193095", "nome": "Sistema Especial 1793814693480 Alterado", "ativo": true, "ordem": 2, "campo_id": "603f10e0-824a-4c1d-bc5b-8af4ac3b286c", "created_at": "2026-11-04T17:51:33.488Z", "updated_at": "2026-11-04T17:51:33.579Z"}	127.0.0.1	Desconhecido	2026-11-04 14:51:33.580477-03
00a51691-6ec2-417c-8f75-d876c0bfdb9c	3de5a022-11b4-414d-92b0-9157e56abd52	abertura_chamado	chamados	990c7398-6879-4a5b-aea6-ef9b2950f623	\N	{"grupo_id": "6b69b5e5-c3db-4340-8feb-ddd5673ea1b7", "categoria": "software", "protocolo": "SC-202611-1065"}	127.0.0.1	Desconhecido	2026-11-04 14:51:33.63722-03
314f39d2-4c8b-4b79-846a-4f6e9dfee6d2	bb70d913-9e9e-48a1-b07b-a744998f601a	atualizacao_opcao_formulario	opcoes_campo_formulario	a0ba7c02-ce3d-4164-81e7-aa1fcd193095	{"id": "a0ba7c02-ce3d-4164-81e7-aa1fcd193095", "nome": "Sistema Especial 1793814693480 Alterado", "ativo": true, "ordem": 2, "campo_id": "603f10e0-824a-4c1d-bc5b-8af4ac3b286c", "created_at": "2026-11-04T17:51:33.488Z", "updated_at": "2026-11-04T17:51:33.579Z"}	{"id": "a0ba7c02-ce3d-4164-81e7-aa1fcd193095", "nome": "Sistema Especial 1793814693480 Alterado", "ativo": false, "ordem": 2, "campo_id": "603f10e0-824a-4c1d-bc5b-8af4ac3b286c", "created_at": "2026-11-04T17:51:33.488Z", "updated_at": "2026-11-04T17:51:33.643Z"}	127.0.0.1	Desconhecido	2026-11-04 14:51:33.644878-03
3e449b47-5887-46bf-82eb-5742d12166c9	3de5a022-11b4-414d-92b0-9157e56abd52	abertura_chamado	chamados	9014ccbf-74fb-4562-8a0f-42f50c753067	\N	{"grupo_id": "6b69b5e5-c3db-4340-8feb-ddd5673ea1b7", "categoria": "software", "protocolo": "SC-202611-1066"}	127.0.0.1	Desconhecido	2026-11-04 14:51:33.682567-03
bfa83a6b-6dad-4582-887b-07e4e257bcf0	bb70d913-9e9e-48a1-b07b-a744998f601a	criacao_ramal	ramais_internos	c2584179-d731-4f48-af89-a8f100930b5c	\N	{"id": "c2584179-d731-4f48-af89-a8f100930b5c", "ativo": true, "ramal": "987", "setor": "Setor Teste Automatizado 1793816667722", "descricao": "Prédio Anexo Sala 10", "created_at": "2026-11-04T18:24:27.727Z", "updated_at": "2026-11-04T18:24:27.727Z", "observacoes": null, "pagina_origem": 1}	127.0.0.1	Desconhecido	2026-11-04 15:24:27.731239-03
24dd8c65-0012-43a3-9175-953ed4c1e0e4	bb70d913-9e9e-48a1-b07b-a744998f601a	atualizacao_ramal	ramais_internos	c2584179-d731-4f48-af89-a8f100930b5c	{"id": "c2584179-d731-4f48-af89-a8f100930b5c", "ativo": true, "ramal": "987", "setor": "Setor Teste Automatizado 1793816667722", "descricao": "Prédio Anexo Sala 10", "created_at": "2026-11-04T18:24:27.727Z", "updated_at": "2026-11-04T18:24:27.727Z", "observacoes": null, "pagina_origem": 1}	{"id": "c2584179-d731-4f48-af89-a8f100930b5c", "ativo": true, "ramal": "988", "setor": "Setor Teste Automatizado 1793816667722", "descricao": "Prédio Anexo Sala 10", "created_at": "2026-11-04T18:24:27.727Z", "updated_at": "2026-11-04T18:24:27.786Z", "observacoes": null, "pagina_origem": 1}	127.0.0.1	Desconhecido	2026-11-04 15:24:27.788689-03
ad42fe16-f957-4d71-81e9-ed48a0d5f8b2	bb70d913-9e9e-48a1-b07b-a744998f601a	atualizacao_ramal	ramais_internos	c2584179-d731-4f48-af89-a8f100930b5c	{"id": "c2584179-d731-4f48-af89-a8f100930b5c", "ativo": true, "ramal": "988", "setor": "Setor Teste Automatizado 1793816667722", "descricao": "Prédio Anexo Sala 10", "created_at": "2026-11-04T18:24:27.727Z", "updated_at": "2026-11-04T18:24:27.786Z", "observacoes": null, "pagina_origem": 1}	{"id": "c2584179-d731-4f48-af89-a8f100930b5c", "ativo": false, "ramal": "988", "setor": "Setor Teste Automatizado 1793816667722", "descricao": "Prédio Anexo Sala 10", "created_at": "2026-11-04T18:24:27.727Z", "updated_at": "2026-11-04T18:24:27.794Z", "observacoes": null, "pagina_origem": 1}	127.0.0.1	Desconhecido	2026-11-04 15:24:27.795349-03
e53a4445-510a-4bd4-b145-30d9c5a869a6	bb70d913-9e9e-48a1-b07b-a744998f601a	atualizacao_ramal	ramais_internos	c2584179-d731-4f48-af89-a8f100930b5c	{"id": "c2584179-d731-4f48-af89-a8f100930b5c", "ativo": false, "ramal": "988", "setor": "Setor Teste Automatizado 1793816667722", "descricao": "Prédio Anexo Sala 10", "created_at": "2026-11-04T18:24:27.727Z", "updated_at": "2026-11-04T18:24:27.794Z", "observacoes": null, "pagina_origem": 1}	{"id": "c2584179-d731-4f48-af89-a8f100930b5c", "ativo": true, "ramal": "988", "setor": "Setor Teste Automatizado 1793816667722", "descricao": "Prédio Anexo Sala 10", "created_at": "2026-11-04T18:24:27.727Z", "updated_at": "2026-11-04T18:24:27.806Z", "observacoes": null, "pagina_origem": 1}	127.0.0.1	Desconhecido	2026-11-04 15:24:27.808331-03
c7730536-f590-4837-88da-3f2169b9d1e2	bb70d913-9e9e-48a1-b07b-a744998f601a	exclusao_ramal	ramais_internos	c2584179-d731-4f48-af89-a8f100930b5c	{"id": "c2584179-d731-4f48-af89-a8f100930b5c", "ativo": true, "ramal": "988", "setor": "Setor Teste Automatizado 1793816667722", "descricao": "Prédio Anexo Sala 10", "created_at": "2026-11-04T18:24:27.727Z", "updated_at": "2026-11-04T18:24:27.806Z", "observacoes": null, "pagina_origem": 1}	\N	127.0.0.1	Desconhecido	2026-11-04 15:24:27.814616-03
f5310996-814d-43fb-b4a6-86d87acf5648	e1eaa64d-b091-414e-ac53-f442f7170db3	login_sucesso	usuarios	e1eaa64d-b091-414e-ac53-f442f7170db3	\N	{"login": "maicons"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-04 15:49:33.617115-03
08f12a45-5737-45d9-9081-ba9f30353cfa	bb70d913-9e9e-48a1-b07b-a744998f601a	login_falha	usuarios	bb70d913-9e9e-48a1-b07b-a744998f601a	\N	{"login": "master.admin", "motivo": "Senha incorreta"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-04 15:51:30.637512-03
74564e66-8ab5-4304-a0b2-f74c8e93697e	bb70d913-9e9e-48a1-b07b-a744998f601a	login_sucesso	usuarios	bb70d913-9e9e-48a1-b07b-a744998f601a	\N	{"login": "master.admin"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-04 15:51:35.932225-03
8c125a81-0164-4743-9d9a-e2dcdf74d32f	bb70d913-9e9e-48a1-b07b-a744998f601a	atualizacao_ramal	ramais_internos	a40f8a3b-0ca9-45fc-9457-a9e8a74966aa	{"id": "a40f8a3b-0ca9-45fc-9457-a9e8a74966aa", "ativo": true, "ramal": "726", "setor": "Portaria - Neto / Supervisão", "descricao": null, "created_at": "2026-11-04T18:11:59.401Z", "updated_at": "2026-11-04T18:11:59.401Z", "observacoes": null, "pagina_origem": 1}	{"id": "a40f8a3b-0ca9-45fc-9457-a9e8a74966aa", "ativo": true, "ramal": "726", "setor": "Portaria", "descricao": null, "created_at": "2026-11-04T18:11:59.401Z", "updated_at": "2026-11-04T18:53:17.502Z", "observacoes": null, "pagina_origem": 1}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-04 15:53:17.50557-03
7ca54aab-ab07-4791-892d-c5d0cab234d1	bb70d913-9e9e-48a1-b07b-a744998f601a	atualizacao_ramal	ramais_internos	140562d6-cae3-488e-b1cd-e45753ba6a8d	{"id": "140562d6-cae3-488e-b1cd-e45753ba6a8d", "ativo": true, "ramal": "734", "setor": "U.C.T.I", "descricao": null, "created_at": "2026-11-04T18:11:59.353Z", "updated_at": "2026-11-04T18:11:59.353Z", "observacoes": null, "pagina_origem": 1}	{"id": "140562d6-cae3-488e-b1cd-e45753ba6a8d", "ativo": true, "ramal": "734", "setor": "UCTI", "descricao": null, "created_at": "2026-11-04T18:11:59.353Z", "updated_at": "2026-11-04T18:53:39.387Z", "observacoes": null, "pagina_origem": 1}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-04 15:53:39.388345-03
2bf9a6ae-1350-4e7c-820e-50f90eadfb4d	bb70d913-9e9e-48a1-b07b-a744998f601a	atualizacao_ramal	ramais_internos	ddae24ea-593a-4454-b62a-cdf4fbc25a22	{"id": "ddae24ea-593a-4454-b62a-cdf4fbc25a22", "ativo": true, "ramal": "541", "setor": "U.T.I", "descricao": null, "created_at": "2026-11-04T18:11:59.355Z", "updated_at": "2026-11-04T18:11:59.355Z", "observacoes": null, "pagina_origem": 1}	{"id": "ddae24ea-593a-4454-b62a-cdf4fbc25a22", "ativo": true, "ramal": "541", "setor": "UTI", "descricao": null, "created_at": "2026-11-04T18:11:59.355Z", "updated_at": "2026-11-04T18:53:48.471Z", "observacoes": null, "pagina_origem": 1}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-04 15:53:48.472371-03
9f63c897-cd70-43b5-9103-db5a064f78ef	bb70d913-9e9e-48a1-b07b-a744998f601a	atualizacao_ramal	ramais_internos	8576fe13-4096-4fad-9c50-235931f3d2fc	{"id": "8576fe13-4096-4fad-9c50-235931f3d2fc", "ativo": true, "ramal": "749", "setor": "U.T.I 2", "descricao": null, "created_at": "2026-11-04T18:11:59.357Z", "updated_at": "2026-11-04T18:11:59.357Z", "observacoes": null, "pagina_origem": 1}	{"id": "8576fe13-4096-4fad-9c50-235931f3d2fc", "ativo": true, "ramal": "749", "setor": "UTI 2", "descricao": null, "created_at": "2026-11-04T18:11:59.357Z", "updated_at": "2026-11-04T18:53:57.653Z", "observacoes": null, "pagina_origem": 1}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-04 15:53:57.654162-03
7da09c6c-7532-450c-a002-ddbc5882ebb4	bb70d913-9e9e-48a1-b07b-a744998f601a	atualizacao_ramal	ramais_internos	527bf489-ed17-484b-96df-298f1afb9363	{"id": "527bf489-ed17-484b-96df-298f1afb9363", "ativo": true, "ramal": "506", "setor": "U.T.I - Supervisão", "descricao": null, "created_at": "2026-11-04T18:11:59.360Z", "updated_at": "2026-11-04T18:11:59.360Z", "observacoes": null, "pagina_origem": 1}	{"id": "527bf489-ed17-484b-96df-298f1afb9363", "ativo": true, "ramal": "506", "setor": "UTI - Supervisão", "descricao": null, "created_at": "2026-11-04T18:11:59.360Z", "updated_at": "2026-11-04T18:54:16.513Z", "observacoes": null, "pagina_origem": 1}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-04 15:54:16.514127-03
8f0f23e6-f4e1-490f-a119-fc3b5b4f121c	bb70d913-9e9e-48a1-b07b-a744998f601a	edicao_usuario	usuarios	fb735ad6-9795-498a-82b9-7d31d5da13d8	{"id": "fb735ad6-9795-498a-82b9-7d31d5da13d8", "re": "9910", "nome": "Cristian Almeirda", "ativo": true, "cargo": "Analista de Redes", "email": "cristian@santacasadepelotas.com.br", "login": "cristian", "setor_id": "8ffbf951-0c8b-4299-aba8-04c5ec226db5", "perfil_id": "384a9efb-4181-4949-b5e7-ada7d10d85d5", "avatar_url": null, "created_at": "2026-10-26T11:31:24.565Z", "senha_hash": "$2a$10$7mkIWcDNph4TK3D/yWnq4e.2J9lvbuHAAIBGCzgB73EIBUh.7sqzS", "updated_at": "2026-11-03T14:02:10.939Z", "pode_atender": true, "trocar_senha": false, "perfil_codigo": "tecnico", "telefone_ramal": null}	{"id": "fb735ad6-9795-498a-82b9-7d31d5da13d8", "re": "9910", "nome": "Cristian Almeirda", "ativo": true, "cargo": "Analista de Redes", "email": "cristian@santacasadepelotas.com.br", "login": "cristian", "updated_at": "2026-11-04T18:55:39.615Z", "pode_atender": true, "trocar_senha": false}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-04 15:55:39.6167-03
849ee0b0-a3e1-4f9e-b507-b3adb852186c	42014cfb-de9c-4181-abfa-4ef34b2f4465	login_sucesso	usuarios	42014cfb-de9c-4181-abfa-4ef34b2f4465	\N	{"login": "alexandraalves"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36 OPR/137.0.0.0	2026-11-04 16:09:58.660673-03
8353c6d6-be3a-4add-aca2-6769803ed4ca	e1eaa64d-b091-414e-ac53-f442f7170db3	login_falha	usuarios	e1eaa64d-b091-414e-ac53-f442f7170db3	\N	{"login": "maicons", "motivo": "Senha incorreta"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Safari/537.36	2026-11-04 16:11:08.935636-03
7cdca88b-1749-4405-a4c0-18d761988e95	e1eaa64d-b091-414e-ac53-f442f7170db3	login_sucesso	usuarios	e1eaa64d-b091-414e-ac53-f442f7170db3	\N	{"login": "maicons"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Safari/537.36	2026-11-04 16:11:12.867653-03
16b3b1dd-b4b0-4e57-8473-205fc48eba97	e1eaa64d-b091-414e-ac53-f442f7170db3	assumir_chamado	chamados	31d6c13f-a2c4-41df-b20d-92fcf0f3e152	{"tecnico_anterior": null}	{"tecnico_novo": "e1eaa64d-b091-414e-ac53-f442f7170db3"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Safari/537.36	2026-11-04 16:11:20.871911-03
08d8e1d2-68c4-40d6-917c-c6569a2fc119	bb70d913-9e9e-48a1-b07b-a744998f601a	login_sucesso	usuarios	bb70d913-9e9e-48a1-b07b-a744998f601a	\N	{"login": "master.admin"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36 OPR/139.0.0.0	2026-11-05 08:20:11.263926-03
8cdb6a29-7106-442e-bed2-683521894f40	bb70d913-9e9e-48a1-b07b-a744998f601a	login_sucesso	usuarios	bb70d913-9e9e-48a1-b07b-a744998f601a	\N	{"login": "master.admin"}	10.101.0.31	Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Mobile/15E148 Safari/604.1	2026-11-05 08:27:23.950457-03
28412529-00b3-4987-ba6b-742ff093be13	42014cfb-de9c-4181-abfa-4ef34b2f4465	login_sucesso	usuarios	42014cfb-de9c-4181-abfa-4ef34b2f4465	\N	{"login": "alexandraalves"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36 OPR/139.0.0.0	2026-11-05 10:35:29.355402-03
5bb02bef-ba64-47e2-862e-5c0d3bfd1b49	\N	login_falha	usuarios	\N	\N	{"login": "master", "motivo": "Usuário não encontrado"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36 OPR/139.0.0.0	2026-11-10 08:14:59.564355-03
2c3bb40c-13bc-4ca5-95d6-110732c53253	\N	login_falha	usuarios	\N	\N	{"login": "master", "motivo": "Usuário não encontrado"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36 OPR/139.0.0.0	2026-11-10 08:15:02.834446-03
9972423c-02ed-4c72-9ff4-32c6c8f1fa87	\N	login_falha	usuarios	\N	\N	{"login": "master", "motivo": "Usuário não encontrado"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36 OPR/139.0.0.0	2026-11-10 08:15:04.2442-03
ef367fcf-15d3-4bfe-afd8-3d63779acae9	\N	login_falha	usuarios	\N	\N	{"login": "master", "motivo": "Usuário não encontrado"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36 OPR/139.0.0.0	2026-11-10 08:15:12.358582-03
0906a849-c626-48ba-b57e-e34e7acef018	\N	login_falha	usuarios	\N	\N	{"login": "master", "motivo": "Usuário não encontrado"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36 OPR/139.0.0.0	2026-11-10 08:15:19.061858-03
27ad7ef3-a949-416c-a266-8b29ec09a6ea	\N	login_falha	usuarios	\N	\N	{"login": "master", "motivo": "Usuário não encontrado"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36 OPR/139.0.0.0	2026-11-10 08:15:21.236044-03
c774569d-89eb-4617-b87a-c90657f39147	e1eaa64d-b091-414e-ac53-f442f7170db3	login_sucesso	usuarios	e1eaa64d-b091-414e-ac53-f442f7170db3	\N	{"login": "maicons"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36 OPR/139.0.0.0	2026-11-10 08:15:32.466206-03
8318bf66-552d-4390-9395-4868347d5a2e	e1eaa64d-b091-414e-ac53-f442f7170db3	login_falha	usuarios	e1eaa64d-b091-414e-ac53-f442f7170db3	\N	{"login": "maicons", "motivo": "Senha incorreta"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36 OPR/139.0.0.0	2026-11-10 08:24:57.511172-03
d345233e-dc6b-47a2-85a0-e3af425aa89c	e1eaa64d-b091-414e-ac53-f442f7170db3	login_sucesso	usuarios	e1eaa64d-b091-414e-ac53-f442f7170db3	\N	{"login": "maicons"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36 OPR/139.0.0.0	2026-11-10 08:25:01.445595-03
3419a2e1-7490-4db2-86eb-ba2e6f6bea83	e1eaa64d-b091-414e-ac53-f442f7170db3	login_falha	usuarios	e1eaa64d-b091-414e-ac53-f442f7170db3	\N	{"login": "maicons", "motivo": "Senha incorreta"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36 OPR/139.0.0.0	2026-11-10 08:25:49.726888-03
3136fff9-1902-47a8-aec5-4c13fbc7c197	e1eaa64d-b091-414e-ac53-f442f7170db3	login_sucesso	usuarios	e1eaa64d-b091-414e-ac53-f442f7170db3	\N	{"login": "maicons"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36 OPR/139.0.0.0	2026-11-10 08:25:53.965608-03
34db60a3-6549-41f8-bec8-6a1e271d0fc6	e1eaa64d-b091-414e-ac53-f442f7170db3	login_sucesso	usuarios	e1eaa64d-b091-414e-ac53-f442f7170db3	\N	{"login": "maicons"}	10.101.1.95	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	2026-11-10 08:32:57.40954-03
13ee50f2-0d95-41c0-a360-da673bcc8fac	\N	login_falha	usuarios	\N	\N	{"login": "master", "motivo": "Usuário não encontrado"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36 OPR/139.0.0.0	2026-11-11 08:24:51.224655-03
86863b6c-1376-4d17-8ad0-b2b0cfcdc1c5	\N	login_falha	usuarios	\N	\N	{"login": "master", "motivo": "Usuário não encontrado"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36 OPR/139.0.0.0	2026-11-11 08:24:56.973177-03
43119c92-53c9-492d-abf1-be3c76a4e2d8	\N	login_falha	usuarios	\N	\N	{"login": "master", "motivo": "Usuário não encontrado"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36 OPR/139.0.0.0	2026-11-11 08:25:45.84234-03
bb882b92-b833-4c5b-8610-c8e98a85b9b8	\N	login_falha	usuarios	\N	\N	{"login": "master", "motivo": "Usuário não encontrado"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36 OPR/139.0.0.0	2026-11-11 08:25:49.640604-03
cefa55d4-93fc-440f-a0d5-edf13d45579e	\N	login_falha	usuarios	\N	\N	{"login": "master", "motivo": "Usuário não encontrado"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36 OPR/139.0.0.0	2026-11-11 08:25:53.260378-03
5d3cc5ca-343a-480d-9d7f-cff2e787485b	e1eaa64d-b091-414e-ac53-f442f7170db3	login_falha	usuarios	e1eaa64d-b091-414e-ac53-f442f7170db3	\N	{"login": "maicons", "motivo": "Senha incorreta"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36 OPR/139.0.0.0	2026-11-11 08:26:05.543086-03
abebdfb2-49c9-4ba8-a43c-60d58e25bf91	e1eaa64d-b091-414e-ac53-f442f7170db3	login_falha	usuarios	e1eaa64d-b091-414e-ac53-f442f7170db3	\N	{"login": "maicons", "motivo": "Senha incorreta"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36 OPR/139.0.0.0	2026-11-11 08:26:13.42926-03
9ac6f98f-02d6-478f-b87a-37563357d51a	e1eaa64d-b091-414e-ac53-f442f7170db3	login_sucesso	usuarios	e1eaa64d-b091-414e-ac53-f442f7170db3	\N	{"login": "maicons"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36 OPR/139.0.0.0	2026-11-11 08:26:17.600842-03
a5b92221-5664-4816-920a-4baca6eaa5ee	e1eaa64d-b091-414e-ac53-f442f7170db3	login_sucesso	usuarios	e1eaa64d-b091-414e-ac53-f442f7170db3	\N	{"login": "maicons"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36 OPR/139.0.0.0	2026-11-11 08:43:14.155667-03
b4031867-1ea7-4ed2-b8ba-e587c385a3ce	e1eaa64d-b091-414e-ac53-f442f7170db3	login_sucesso	usuarios	e1eaa64d-b091-414e-ac53-f442f7170db3	\N	{"login": "maicons"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	2026-11-11 14:48:05.602077-03
a3cd2223-e2b3-4979-813e-e2f790459923	e1eaa64d-b091-414e-ac53-f442f7170db3	login_falha	usuarios	e1eaa64d-b091-414e-ac53-f442f7170db3	\N	{"login": "maicons", "motivo": "Senha incorreta"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	2026-11-11 14:55:50.913731-03
9201f494-8661-4716-bced-fcf3d4b58d8d	e1eaa64d-b091-414e-ac53-f442f7170db3	login_sucesso	usuarios	e1eaa64d-b091-414e-ac53-f442f7170db3	\N	{"login": "maicons"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	2026-11-11 14:55:54.855483-03
1d34157f-37b3-415f-bd9d-ecb29642dc18	e1eaa64d-b091-414e-ac53-f442f7170db3	login_sucesso	usuarios	e1eaa64d-b091-414e-ac53-f442f7170db3	\N	{"login": "maicons"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	2026-11-11 15:13:39.690219-03
f6d2a5b2-f1e3-44fb-96a0-77e051f2c1f2	e1eaa64d-b091-414e-ac53-f442f7170db3	login_falha	usuarios	e1eaa64d-b091-414e-ac53-f442f7170db3	\N	{"login": "maicons", "motivo": "Senha incorreta"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36 OPR/139.0.0.0	2026-11-11 15:29:00.029344-03
b224240c-c02c-43fc-9008-42e1392eda76	e1eaa64d-b091-414e-ac53-f442f7170db3	login_sucesso	usuarios	e1eaa64d-b091-414e-ac53-f442f7170db3	\N	{"login": "maicons"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36 OPR/139.0.0.0	2026-11-11 15:29:03.910309-03
752840fb-bc32-43d0-9fe1-f5a9dc7d3030	e1eaa64d-b091-414e-ac53-f442f7170db3	login_sucesso	usuarios	e1eaa64d-b091-414e-ac53-f442f7170db3	\N	{"login": "maicons"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36 OPR/139.0.0.0	2026-11-11 15:34:01.748906-03
f3ddec6a-2ef1-4c2b-90c2-f543f258fa93	e1eaa64d-b091-414e-ac53-f442f7170db3	login_sucesso	usuarios	e1eaa64d-b091-414e-ac53-f442f7170db3	\N	{"login": "maicons"}	10.101.0.151	Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	2026-11-12 11:43:31.847854-03
ede123dc-99e4-4183-a1f0-afcf9eb33653	e1eaa64d-b091-414e-ac53-f442f7170db3	login_sucesso	usuarios	e1eaa64d-b091-414e-ac53-f442f7170db3	\N	{"login": "maicons"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	2026-11-12 13:49:18.042967-03
13684309-5709-4718-8cec-47bbf8caf9bc	e1eaa64d-b091-414e-ac53-f442f7170db3	login_sucesso	usuarios	e1eaa64d-b091-414e-ac53-f442f7170db3	\N	{"login": "maicons"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	2026-11-13 14:36:19.398861-03
2facc40b-c301-4cb0-8457-9e244581bc2a	e1eaa64d-b091-414e-ac53-f442f7170db3	login_sucesso	usuarios	e1eaa64d-b091-414e-ac53-f442f7170db3	\N	{"login": "maicons"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	2026-11-13 15:16:57.752156-03
2bcd9cc8-22fa-48b2-9950-8792cff23a25	e1eaa64d-b091-414e-ac53-f442f7170db3	login_sucesso	usuarios	e1eaa64d-b091-414e-ac53-f442f7170db3	\N	{"login": "maicons"}	172.16.0.127	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	2026-11-15 17:55:38.4841-03
3ce57bd1-12b1-4e23-a29e-0b5e727c247e	e1eaa64d-b091-414e-ac53-f442f7170db3	login_falha	usuarios	e1eaa64d-b091-414e-ac53-f442f7170db3	\N	{"login": "maicons", "motivo": "Senha incorreta"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36 OPR/140.0.0.0	2026-11-17 16:32:53.826827-03
1006dbca-6ec9-46bb-9ab7-c8dccf022829	e1eaa64d-b091-414e-ac53-f442f7170db3	login_sucesso	usuarios	e1eaa64d-b091-414e-ac53-f442f7170db3	\N	{"login": "maicons"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36 OPR/140.0.0.0	2026-11-17 16:32:58.229525-03
3df2239f-37dc-4fa6-a682-0e6f9a683a63	e1eaa64d-b091-414e-ac53-f442f7170db3	login_sucesso	usuarios	e1eaa64d-b091-414e-ac53-f442f7170db3	\N	{"login": "maicons"}	192.168.0.224	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36	2026-11-23 17:00:25.511601-03
6cb66a43-5660-4138-90a1-e595194818b9	e1eaa64d-b091-414e-ac53-f442f7170db3	abertura_chamado	chamados	78ec6432-5c8a-47e2-8cca-2971c55e7d39	\N	{"grupo_id": "6b69b5e5-c3db-4340-8feb-ddd5673ea1b7", "categoria": "solicitar-login", "protocolo": "SC-202611-1068"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36 OPR/140.0.0.0	2026-11-24 13:46:11.011063-03
29d4c629-f269-44e6-8163-3833bc705914	e1eaa64d-b091-414e-ac53-f442f7170db3	assumir_chamado	chamados	78ec6432-5c8a-47e2-8cca-2971c55e7d39	{"tecnico_anterior": null}	{"tecnico_novo": "e1eaa64d-b091-414e-ac53-f442f7170db3"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36 OPR/140.0.0.0	2026-11-24 13:46:21.63931-03
8e10b34f-493b-41bb-8756-fbbd6328a498	\N	login_falha	usuarios	\N	\N	{"login": "master", "motivo": "Usuário não encontrado"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36 OPR/140.0.0.0	2026-11-24 13:47:11.778272-03
f85eca32-cb96-4334-b970-09d62cbef470	\N	login_falha	usuarios	\N	\N	{"login": "master", "motivo": "Usuário não encontrado"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36 OPR/140.0.0.0	2026-11-24 13:47:15.299339-03
f83ac051-8c14-4120-82dc-6bc0b8d81971	\N	login_falha	usuarios	\N	\N	{"login": "master", "motivo": "Usuário não encontrado"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36 OPR/140.0.0.0	2026-11-24 13:47:18.260008-03
aa0522d5-848f-4237-b317-9e190f23d05b	bb70d913-9e9e-48a1-b07b-a744998f601a	login_falha	usuarios	bb70d913-9e9e-48a1-b07b-a744998f601a	\N	{"login": "master.admin", "motivo": "Senha incorreta"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36 OPR/140.0.0.0	2026-11-24 13:47:25.626932-03
54ba3bb2-8e8e-4ec4-9425-2dd7da0e8d8f	bb70d913-9e9e-48a1-b07b-a744998f601a	login_falha	usuarios	bb70d913-9e9e-48a1-b07b-a744998f601a	\N	{"login": "master.admin", "motivo": "Senha incorreta"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36 OPR/140.0.0.0	2026-11-24 13:47:28.586467-03
30dd4c74-e49b-4dd5-9856-82c7b6cc9bc0	bb70d913-9e9e-48a1-b07b-a744998f601a	login_falha	usuarios	bb70d913-9e9e-48a1-b07b-a744998f601a	\N	{"login": "master.admin", "motivo": "Senha incorreta"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36 OPR/140.0.0.0	2026-11-24 13:47:32.105396-03
eaf73147-9823-4efe-867d-87a8e68e1b58	bb70d913-9e9e-48a1-b07b-a744998f601a	login_falha	usuarios	bb70d913-9e9e-48a1-b07b-a744998f601a	\N	{"login": "master.admin", "motivo": "Senha incorreta"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36 OPR/140.0.0.0	2026-11-24 13:47:44.913867-03
116c7d58-31a8-4fc8-8466-777690a526ba	bb70d913-9e9e-48a1-b07b-a744998f601a	login_falha	usuarios	bb70d913-9e9e-48a1-b07b-a744998f601a	\N	{"login": "master.admin", "motivo": "Senha incorreta"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36 OPR/140.0.0.0	2026-11-24 13:47:45.730791-03
8a94d836-903f-46f7-8da3-abeb245ba9bd	bb70d913-9e9e-48a1-b07b-a744998f601a	login_falha	usuarios	bb70d913-9e9e-48a1-b07b-a744998f601a	\N	{"login": "master.admin", "motivo": "Senha incorreta"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36 OPR/140.0.0.0	2026-11-24 13:47:49.136172-03
7db42b54-2def-4b76-a2ae-285182d40fc0	bb70d913-9e9e-48a1-b07b-a744998f601a	login_falha	usuarios	bb70d913-9e9e-48a1-b07b-a744998f601a	\N	{"login": "master.admin", "motivo": "Senha incorreta"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36 OPR/140.0.0.0	2026-11-24 13:47:58.142147-03
adf25ea2-6c11-473f-ab18-69d7c06f6f62	bb70d913-9e9e-48a1-b07b-a744998f601a	login_falha	usuarios	bb70d913-9e9e-48a1-b07b-a744998f601a	\N	{"login": "master.admin", "motivo": "Senha incorreta"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36 OPR/140.0.0.0	2026-11-24 13:48:04.889138-03
37edb6e4-b80f-4e19-9032-5db84288ccef	bb70d913-9e9e-48a1-b07b-a744998f601a	login_falha	usuarios	bb70d913-9e9e-48a1-b07b-a744998f601a	\N	{"login": "master.admin", "motivo": "Senha incorreta"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36 OPR/140.0.0.0	2026-11-24 13:48:11.335989-03
eb4fa81e-b8e5-40c8-971b-ca5b794daca7	bb70d913-9e9e-48a1-b07b-a744998f601a	login_falha	usuarios	bb70d913-9e9e-48a1-b07b-a744998f601a	\N	{"login": "master.admin", "motivo": "Senha incorreta"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36 OPR/140.0.0.0	2026-11-24 13:48:14.932602-03
8c5d7a65-1abd-481c-b2ae-72034a9ee97b	e1eaa64d-b091-414e-ac53-f442f7170db3	login_sucesso	usuarios	e1eaa64d-b091-414e-ac53-f442f7170db3	\N	{"login": "maicons"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36 OPR/140.0.0.0	2026-11-24 13:48:30.6113-03
3a85074c-da95-4015-8c36-9123eec96b62	0778a025-2b8a-4276-a036-b2b176e76e24	login_falha	usuarios	0778a025-2b8a-4276-a036-b2b176e76e24	\N	{"login": "gabriel", "motivo": "Senha incorreta"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36 OPR/140.0.0.0	2026-11-24 13:49:28.569391-03
0a942889-242e-4bc6-ac68-6e56b744c09a	\N	login_falha	usuarios	\N	\N	{"login": "gabriellang", "motivo": "Usuário não encontrado"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36 OPR/140.0.0.0	2026-11-24 13:49:34.320338-03
a4f50714-65d8-482e-9322-0724ac8e6f9b	\N	login_falha	usuarios	\N	\N	{"login": "admin", "motivo": "Usuário não encontrado"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36 OPR/140.0.0.0	2026-11-24 13:49:45.572116-03
757f2510-067b-4010-9c61-e25cf70e961c	0778a025-2b8a-4276-a036-b2b176e76e24	login_falha	usuarios	0778a025-2b8a-4276-a036-b2b176e76e24	\N	{"login": "gabriel", "motivo": "Senha incorreta"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36 OPR/140.0.0.0	2026-11-24 13:58:56.013788-03
cc032d44-2690-4207-b714-631fe0572ce9	0778a025-2b8a-4276-a036-b2b176e76e24	login_falha	usuarios	0778a025-2b8a-4276-a036-b2b176e76e24	\N	{"login": "gabriel", "motivo": "Senha incorreta"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36 OPR/140.0.0.0	2026-11-24 13:59:01.666538-03
981043c7-1212-4207-a325-39bb202677f0	0778a025-2b8a-4276-a036-b2b176e76e24	login_falha	usuarios	0778a025-2b8a-4276-a036-b2b176e76e24	\N	{"login": "gabriel", "motivo": "Senha incorreta"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36 OPR/140.0.0.0	2026-11-24 13:59:04.994493-03
9bfce6dd-8e77-4645-bb8e-94e62ef8242c	0778a025-2b8a-4276-a036-b2b176e76e24	login_falha	usuarios	0778a025-2b8a-4276-a036-b2b176e76e24	\N	{"login": "gabriel", "motivo": "Senha incorreta"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36 OPR/140.0.0.0	2026-11-24 13:59:05.50958-03
e2df78d0-0b78-4a9f-8c33-ca3439d1e7e8	d0c67c20-6146-445b-b34d-2c8dc3423acf	login_sucesso	usuarios	d0c67c20-6146-445b-b34d-2c8dc3423acf	\N	{"login": "master"}	127.0.0.1	curl/8.18.0	2026-11-24 14:13:11.498195-03
d551691a-0e06-4b92-afbe-91e46572d573	d0c67c20-6146-445b-b34d-2c8dc3423acf	login_sucesso	usuarios	d0c67c20-6146-445b-b34d-2c8dc3423acf	\N	{"login": "master"}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36 OPR/140.0.0.0	2026-11-24 14:13:39.624408-03
faf445f4-a9cb-4302-b6f3-9415260bf5ac	d0c67c20-6146-445b-b34d-2c8dc3423acf	edicao_usuario	usuarios	f5d01ebe-bdc7-45c4-a8e0-fb1deb56141d	{"id": "f5d01ebe-bdc7-45c4-a8e0-fb1deb56141d", "re": "000002", "nome": "BRUNO BARROS SCHIMITHES", "ativo": true, "cargo": null, "email": null, "login": "brunoschimites", "setor_id": "f4ee0157-8f78-471d-a44d-ab8303dde0a0", "perfil_id": "384a9efb-4181-4949-b5e7-ada7d10d85d5", "avatar_url": null, "created_at": "2026-11-03T18:28:29.643Z", "senha_hash": "$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm", "updated_at": "2026-11-24T17:01:44.960Z", "pode_atender": false, "trocar_senha": true, "perfil_codigo": "tecnico", "telefone_ramal": null}	{"id": "f5d01ebe-bdc7-45c4-a8e0-fb1deb56141d", "re": "000002", "nome": "BRUNO BARROS SCHIMITHES", "ativo": true, "cargo": null, "email": null, "login": "brunoschimites", "updated_at": "2026-11-24T17:15:21.993Z", "pode_atender": true, "trocar_senha": true}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36 OPR/140.0.0.0	2026-11-24 14:15:21.995009-03
4d2d166c-aba0-41fc-8509-1803761d0e92	d0c67c20-6146-445b-b34d-2c8dc3423acf	edicao_usuario	usuarios	0079b8d6-92c6-4f92-85ff-1f424d8f2f23	{"id": "0079b8d6-92c6-4f92-85ff-1f424d8f2f23", "re": "samuels", "nome": "SAMUEL OLIVEIRA DA SILVEIRA", "ativo": true, "cargo": "", "email": "", "login": "samuels", "setor_id": "a6753b7f-957b-48be-a434-aa6186881aeb", "perfil_id": "514da07c-6a7f-49cd-a222-b75f0f7cb62a", "avatar_url": null, "created_at": "2026-11-03T13:01:55.382Z", "senha_hash": "$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm", "updated_at": "2026-11-24T17:01:44.960Z", "pode_atender": false, "trocar_senha": true, "perfil_codigo": "gestor", "telefone_ramal": null}	{"id": "0079b8d6-92c6-4f92-85ff-1f424d8f2f23", "re": "samuels", "nome": "SAMUEL OLIVEIRA DA SILVEIRA", "ativo": true, "cargo": "", "email": "", "login": "samuels", "updated_at": "2026-11-24T17:15:45.682Z", "pode_atender": true, "trocar_senha": true}	192.168.2.214	Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36 OPR/140.0.0.0	2026-11-24 14:15:45.683145-03
\.


--
-- Data for Name: avaliacoes; Type: TABLE DATA; Schema: public; Owner: mp_app
--

COPY public.avaliacoes (id, chamado_id, usuario_id, nota, comentario, created_at) FROM stdin;
725b0ae9-2b3b-4828-a07e-610bde58b2ea	31d6c13f-a2c4-41df-b20d-92fcf0f3e152	42014cfb-de9c-4181-abfa-4ef34b2f4465	5	agil e rapido.	2026-11-04 16:12:20.063152-03
91cdc4b8-37a6-469a-93ba-cf2b355a8901	78ec6432-5c8a-47e2-8cca-2971c55e7d39	e1eaa64d-b091-414e-ac53-f442f7170db3	5	\N	2026-11-24 13:46:58.122449-03
\.


--
-- Data for Name: base_conhecimento; Type: TABLE DATA; Schema: public; Owner: mp_app
--

COPY public.base_conhecimento (id, categoria_id, titulo, conteudo, resumo, tags, palavras_chave, visualizacoes, util_sim, util_nao, ativo, criado_por_id, created_at, updated_at) FROM stdin;
f82ed2e4-7dc3-471a-9bb4-5f65dd10d306	\N	Como encontrar o VNC ou IP do seu computador	Para que a equipe de TI possa realizar o acesso remoto e resolver seu problema com agilidade, você precisa informar o endereço de VNC:\n1. Olhe no canto inferior direito da tela (perto do relógio do Windows).\n2. Procure pelo ícone azul com a letra "V" ou um símbolo de monitor.\n3. Posicione o mouse sobre o ícone ou clique com o botão direito: o endereço IP aparecerá (ex: 10.0.15.82 ou TI-BC-02).\n4. Informe esse número no formulário de chamado.\nCaso o ícone não esteja visível, você também pode abrir o menu Iniciar e digitar "VNC" ou "Meu IP".	Para que a equipe de TI possa realizar o acesso remoto e resolver seu problema com agilidade, você precisa informar o endereço de VNC:\n1. Olhe no cant...	{vnc,ip,acesso_remoto,suporte}	{vnc,ip,"numero vnc","onde fica o vnc","acesso remoto","endereço do computador"}	0	0	0	t	\N	2026-10-26 08:31:24.590989-03	2026-10-26 08:31:24.590989-03
fe9b4d4f-1930-46be-96b9-388aa2233bee	\N	Impressora com luz vermelha piscando ou não imprimindo	Quando a impressora estiver apresentando luz vermelha piscando:\n1. **Verifique o papel**: Abra a bandeja principal e confira se há folhas presas ou amassadas no rolete.\n2. **Confira a tampa**: Certifique-se de que a tampa frontal do toner está completamente travada.\n3. **Reinicie o equipamento**: Desligue a impressora no botão de energia, aguarde 10 segundos e ligue novamente.\n4. **Cabo de rede**: Verifique se o cabo azul de rede atrás da impressora está com as luzinhas verde/laranja acesas.\nSe após esses passos a luz vermelha continuar piscando, abra um chamado na categoria "Hardware e Rede" informando o número do patrimônio da impressora.	Quando a impressora estiver apresentando luz vermelha piscando:\n1. **Verifique o papel**: Abra a bandeja principal e confira se há folhas presas ou am...	{impressora,"luz vermelha","papel preso",hardware}	{impressora,"luz vermelha","não imprime",impressao,"papel preso",toner}	0	0	0	t	\N	2026-10-26 08:31:24.593046-03	2026-10-26 08:31:24.593046-03
81cd548b-ec8b-43e4-b912-6bacfc9c12a2	\N	Como solicitar acesso e novos logins de colaboradores	Para solicitar novos logins para funcionários da Santa Casa:\n1. Utilize a categoria **"Solicitar Login"** na tela inicial do SIC.\n2. Você pode solicitar acesso para múltiplos colaboradores no mesmo chamado clicando no botão **"Adicionar Colaborador"**.\n3. Preencha nome completo, R.E. e o perfil desejado no sistema (ex: SISHOS, PEP, E-mail).\n4. A TI processará as credenciais de forma segura. A primeira senha será temporária e exigirá troca obrigatória no primeiro login.	Para solicitar novos logins para funcionários da Santa Casa:\n1. Utilize a categoria **"Solicitar Login"** na tela inicial do Sistech Desk.\n2. Você pod...	{login,senha,"novo usuario",acesso,sishos,re}	{login,"criar login",senha,"novo acesso","adicionar usuario","novo funcionario"}	0	0	0	t	\N	2026-10-26 08:31:24.593654-03	2026-10-26 08:31:24.593654-03
f8fb7000-46db-417d-ac97-101908fac6d9	\N	Como abrir chamados e prazos de SLA de atendimento	O SIC possui diferentes prazos de atendimento (SLA) conforme a gravidade e categoria:\n- **Software crítico (PEP/SISHOS fora do ar)**: Triagem imediata e atendimento prioritário em até 2 horas.\n- **Hardware e Rede**: Atendimento em até 8 horas úteis.\n- **Solicitação de Login**: Conclusão em até 24 horas úteis.\n- **Relatórios Gerenciais**: Elaboração em até 48 horas úteis.\n- **Novos Programas e Automações**: Análise de viabilidade em até 72 horas úteis.\nAcompanhe sempre o histórico e mensagens dentro do chamado.	O Sistech Desk possui diferentes prazos de atendimento (SLA) conforme a gravidade e categoria:\n- **Software crítico (PEP/SISHOS fora do ar)**: Triagem...	{sla,prazos,"abrir chamado",regras}	{prazo,sla,tempo,demora,urgente,"regras de atendimento"}	0	0	0	t	\N	2026-10-26 08:31:24.594218-03	2026-10-26 08:31:24.594218-03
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
4b1e029d-993b-41bb-8564-272d02f5a449	1f2ac6dd-6d38-4122-b395-9b349a00d6bb	titulo	Título do Chamado	text	t	Ex: Solicitação de arte para campanha de vacinação	[]	1	full	{}	2026-11-03 14:33:01.818511-03
b37bc205-0bf4-4dbb-9356-cc067d96956a	1f2ac6dd-6d38-4122-b395-9b349a00d6bb	descricao	Descrição do Chamado	textarea	t	Descreva o que precisa ser realizado pela equipe de Comunicação e Marketing.	[]	2	full	{}	2026-11-03 14:33:01.818511-03
dcb27bb9-0019-475d-b188-d4d998d6bcb6	e1b64d66-3e0a-4261-a1aa-e0e0606edefe	titulo	Título do Chamado	text	t	Ex: Ar-condicionado não está funcionando	[]	1	full	{}	2026-11-03 14:33:01.818511-03
8d4c25a5-dd92-4817-8afe-54d01b8f285a	e1b64d66-3e0a-4261-a1aa-e0e0606edefe	descricao	Descrição do Chamado	textarea	t	Descreva o problema encontrado e, se necessário, informe a localização exata do equipamento ou ambiente.	[]	2	full	{}	2026-11-03 14:33:01.818511-03
\.


--
-- Data for Name: categorias; Type: TABLE DATA; Schema: public; Owner: mp_app
--

COPY public.categorias (id, nome, slug, descricao, icone, setor_responsavel_id, sla_horas, ativo, ordem, created_at, grupo_atendimento_id) FROM stdin;
dcf9b6a2-eba4-4636-a7b7-2703d837c557	Hardware e Rede	hardware-rede	Problemas físicos em computadores, impressoras com defeito, cabeamento, pontos de rede e internet	Wifi	8ffbf951-0c8b-4299-aba8-04c5ec226db5	8	t	2	2026-10-26 08:31:24.577411-03	6b69b5e5-c3db-4340-8feb-ddd5673ea1b7
771b1846-e214-4758-81bb-6c1e024e3580	Solicitar Login	solicitar-login	Criação de novos acessos, permissões, troca de setor ou liberação para múltiplos colaboradores	UserPlus	8ffbf951-0c8b-4299-aba8-04c5ec226db5	24	t	3	2026-10-26 08:31:24.581123-03	6b69b5e5-c3db-4340-8feb-ddd5673ea1b7
fb18b224-67b7-4dcc-86f6-603ddc2cabd2	Relatório	relatorio	Solicitação de relatórios gerenciais, extração de dados clínicos ou financeiros em Excel, PDF ou BI	FileSpreadsheet	8ffbf951-0c8b-4299-aba8-04c5ec226db5	48	t	4	2026-10-26 08:31:24.584087-03	6b69b5e5-c3db-4340-8feb-ddd5673ea1b7
61a29342-8912-40e6-ae23-8f9393b86926	Novo Software	novo-programa	Propostas de novas ferramentas, sistemas e automação de processos hospitalares	Code	8ffbf951-0c8b-4299-aba8-04c5ec226db5	72	t	5	2026-10-26 08:31:24.587281-03	6b69b5e5-c3db-4340-8feb-ddd5673ea1b7
fac07f84-7d16-40d9-9163-b0c4047ecb11	Comunicação e Marketing	marketing	Solicitações de divulgação, materiais gráficos, campanhas e comunicação institucional.	Megaphone	f4ee0157-8f78-471d-a44d-ab8303dde0a0	24	t	6	2026-11-03 14:33:01.818511-03	f2f142a8-f1fb-479d-b160-48bb9d989910
129278af-cbd0-435b-ae92-2051709f1a9b	Manutenção	manutencao	Solicitações de reparos, instalações e manutenção predial.	Wrench	a6753b7f-957b-48be-a434-aa6186881aeb	24	t	7	2026-11-03 14:33:01.818511-03	d96f9cd3-cea6-44ad-ae56-13d1ba0b2e56
6d083122-23ff-443d-82df-82d039bd15b9	Software	software	Falhas de sistemas hospitalares, lentidão, travamentos e erros em tela.	Monitor	8ffbf951-0c8b-4299-aba8-04c5ec226db5	12	t	1	2026-10-26 08:31:24.568528-03	6b69b5e5-c3db-4340-8feb-ddd5673ea1b7
\.


--
-- Data for Name: chamados; Type: TABLE DATA; Schema: public; Owner: mp_app
--

COPY public.chamados (id, protocolo, categoria_id, setor_solicitante_id, setor_atendimento_id, solicitante_id, tecnico_id, prioridade, status, titulo, descricao, vnc_ou_ip, solucao, data_primeira_resposta, data_resolucao, data_conclusao, prazo_limite, created_at, updated_at, grupo_atendimento_id) FROM stdin;
78fb0deb-a742-4707-8e70-75646ff7f971	SC-202611-1001	dcf9b6a2-eba4-4636-a7b7-2703d837c557	78afdcef-87c5-445f-adf8-21020028c85f	8ffbf951-0c8b-4299-aba8-04c5ec226db5	3de5a022-11b4-414d-92b0-9157e56abd52	\N	media	aberto	Impressora com luz vermelha piscando	Impressora do posto não puxa papel	TI-BC-02	\N	\N	\N	\N	2026-11-03 22:58:59.068-03	2026-11-03 14:58:59.068602-03	2026-11-03 14:58:59.068602-03	6b69b5e5-c3db-4340-8feb-ddd5673ea1b7
f352e109-a00b-4ce4-996e-cc6a542942c3	SC-202611-1002	771b1846-e214-4758-81bb-6c1e024e3580	78afdcef-87c5-445f-adf8-21020028c85f	8ffbf951-0c8b-4299-aba8-04c5ec226db5	3de5a022-11b4-414d-92b0-9157e56abd52	\N	media	aberto	Solicitação de Login — Carlos Silva	Solicitação de liberação de login e acessos aos sistemas:\n• Colaborador 1: Carlos Silva (R.E.: 99881) — Setor: Bloco Cirúrgico — Cargo: Enfermeiro	\N	\N	\N	\N	\N	2026-11-04 14:58:59.119-03	2026-11-03 14:58:59.11987-03	2026-11-03 14:58:59.11987-03	6b69b5e5-c3db-4340-8feb-ddd5673ea1b7
4f993171-13cb-43ca-b784-1dcb86e1975d	SC-202611-1003	fb18b224-67b7-4dcc-86f6-603ddc2cabd2	78afdcef-87c5-445f-adf8-21020028c85f	8ffbf951-0c8b-4299-aba8-04c5ec226db5	3de5a022-11b4-414d-92b0-9157e56abd52	\N	media	aberto	Relatório Mensal de Cirurgias	ESPECIFICAÇÕES DO RELATÓRIO\n• Título do Relatório: Relatório Mensal de Cirurgias\n• Sistema ou Módulo de Origem dos Dados: SISHOS / Bloco\n\nO que é necessário para o relatório:\nExtração em Excel contendo cirurgias por médico\n\nFiltros Necessários:\nNenhum filtro específico informado	\N	\N	\N	\N	\N	2026-11-05 14:58:59.155-03	2026-11-03 14:58:59.155646-03	2026-11-03 14:58:59.155646-03	6b69b5e5-c3db-4340-8feb-ddd5673ea1b7
9e608094-2ee8-40de-ac2d-1dd6edc0ef64	SC-202611-1004	61a29342-8912-40e6-ae23-8f9393b86926	78afdcef-87c5-445f-adf8-21020028c85f	8ffbf951-0c8b-4299-aba8-04c5ec226db5	3de5a022-11b4-414d-92b0-9157e56abd52	\N	media	aberto	Solicitação de Novo Software — Sistema de triagem digital de leitos	PROPOSTA DE NOVO SOFTWARE\n\nDescreva o Novo Software:\nSistema de triagem digital de leitos\n\nComo o Processo Funciona Atualmente:\nPlanilha manual impressa\n\nBenefícios Esperados para a Santa Casa:\nRedução de 40% no tempo de espera do leito	\N	\N	\N	\N	\N	2026-11-06 14:58:59.19-03	2026-11-03 14:58:59.191242-03	2026-11-03 14:58:59.191242-03	6b69b5e5-c3db-4340-8feb-ddd5673ea1b7
9296bf61-d9ac-4a91-a647-99e756bd0561	SC-202611-1005	fac07f84-7d16-40d9-9163-b0c4047ecb11	78afdcef-87c5-445f-adf8-21020028c85f	f4ee0157-8f78-471d-a44d-ab8303dde0a0	3de5a022-11b4-414d-92b0-9157e56abd52	\N	media	aberto	Solicitação de arte para campanha de vacinação	Descreva o que precisa ser realizado pela equipe de Comunicação e Marketing.	\N	\N	\N	\N	\N	2026-11-04 14:58:59.223-03	2026-11-03 14:58:59.223502-03	2026-11-03 14:58:59.223502-03	f2f142a8-f1fb-479d-b160-48bb9d989910
87752d9e-3edf-457b-82cc-c37e9dbffda4	SC-202611-1006	129278af-cbd0-435b-ae92-2051709f1a9b	78afdcef-87c5-445f-adf8-21020028c85f	a6753b7f-957b-48be-a434-aa6186881aeb	3de5a022-11b4-414d-92b0-9157e56abd52	\N	media	aberto	Ar-condicionado não está funcionando	Descreva o problema encontrado e, se necessário, informe a localização exata do equipamento ou ambiente.	\N	\N	\N	\N	\N	2026-11-04 14:58:59.262-03	2026-11-03 14:58:59.262888-03	2026-11-03 14:58:59.262888-03	d96f9cd3-cea6-44ad-ae56-13d1ba0b2e56
ff28c045-644d-4f03-b29d-875dc9ba2650	SC-202611-1000	6d083122-23ff-443d-82df-82d039bd15b9	78afdcef-87c5-445f-adf8-21020028c85f	8ffbf951-0c8b-4299-aba8-04c5ec226db5	3de5a022-11b4-414d-92b0-9157e56abd52	e1eaa64d-b091-414e-ac53-f442f7170db3	media	em_atendimento	Erro ao abrir prontuário eletrônico PEP	Sistema trava na tela de login após atualização	10.0.12.34	\N	\N	\N	\N	2026-11-04 02:58:58.962-03	2026-11-03 14:58:58.963987-03	2026-11-03 14:58:59.399064-03	6b69b5e5-c3db-4340-8feb-ddd5673ea1b7
574403d9-bfa1-4ed4-a5c7-ae2907793fad	SC-202611-1007	6d083122-23ff-443d-82df-82d039bd15b9	3b48a4e0-4db7-4727-8102-677d1e5a4cd1	8ffbf951-0c8b-4299-aba8-04c5ec226db5	7cfc09d5-3655-4260-b2a0-1cb90b881a88	\N	media	aberto	EVOLUÇÕES	Liberar acesso a evoluções de pacientes ambulatorial.	0.10	\N	\N	\N	\N	2026-11-04 03:39:17.163-03	2026-11-03 15:39:17.163541-03	2026-11-03 15:39:17.163541-03	6b69b5e5-c3db-4340-8feb-ddd5673ea1b7
20f5ab36-fe05-4562-889f-257dba25025a	SC-202611-1008	dcf9b6a2-eba4-4636-a7b7-2703d837c557	64209f49-bcd4-4209-9a06-634ff527dae7	8ffbf951-0c8b-4299-aba8-04c5ec226db5	7cfc09d5-3655-4260-b2a0-1cb90b881a88	\N	media	aberto	PROBLEMAS COM PC	COMPUTADOR DA RECEPÇÃO NAO QUER LIGAR.	\N	\N	\N	\N	\N	2026-11-03 23:40:04.876-03	2026-11-03 15:40:04.876492-03	2026-11-03 15:40:04.876492-03	6b69b5e5-c3db-4340-8feb-ddd5673ea1b7
7565f941-43b0-4793-8590-af4bfeae8163	SC-202611-1009	771b1846-e214-4758-81bb-6c1e024e3580	c9a55dd8-6dad-44f4-b18b-e4d58cc39377	8ffbf951-0c8b-4299-aba8-04c5ec226db5	7cfc09d5-3655-4260-b2a0-1cb90b881a88	\N	media	aberto	Solicitação de Login — MAICON COSTA SPITZER	Solicitação de liberação de login e acessos aos sistemas:\n• Colaborador 1: MAICON COSTA SPITZER (R.E.: 10974) — Setor: T.I — Cargo: analista adm	\N	\N	\N	\N	\N	2026-11-04 15:40:53.231-03	2026-11-03 15:40:53.231287-03	2026-11-03 15:40:53.231287-03	6b69b5e5-c3db-4340-8feb-ddd5673ea1b7
c2b331a6-3a95-4485-abb1-d3a83649fff0	SC-202611-1014	fac07f84-7d16-40d9-9163-b0c4047ecb11	3b48a4e0-4db7-4727-8102-677d1e5a4cd1	f4ee0157-8f78-471d-a44d-ab8303dde0a0	7cfc09d5-3655-4260-b2a0-1cb90b881a88	\N	media	aberto	arte para porta	preciso de uma arte para porta "BANCO DE SANGUE" em vermelho	\N	\N	\N	\N	\N	2026-11-04 15:46:07.979-03	2026-11-03 15:46:07.977806-03	2026-11-03 15:46:07.977806-03	f2f142a8-f1fb-479d-b160-48bb9d989910
e5866235-6a3c-4c00-beda-e8d097abfe97	SC-202611-1015	129278af-cbd0-435b-ae92-2051709f1a9b	4772d367-e075-41b6-b3ca-cb716a10c3e4	a6753b7f-957b-48be-a434-aa6186881aeb	7cfc09d5-3655-4260-b2a0-1cb90b881a88	\N	alta	aberto	Ar condicionado parou	ajustar ar condicionado pois o mesmo parou.	\N	\N	\N	\N	\N	2026-11-04 15:46:41.883-03	2026-11-03 15:46:41.883793-03	2026-11-03 15:46:41.883793-03	d96f9cd3-cea6-44ad-ae56-13d1ba0b2e56
c64b0635-882d-473f-bc31-d6d9435f220b	SC-202611-1036	fac07f84-7d16-40d9-9163-b0c4047ecb11	f4ee0157-8f78-471d-a44d-ab8303dde0a0	f4ee0157-8f78-471d-a44d-ab8303dde0a0	3de5a022-11b4-414d-92b0-9157e56abd52	\N	media	aberto	Solicitação de Cartaz Institucional Outubro Rosa	Arte para cartaz em formato A3 sobre prevenção.	\N	\N	\N	\N	\N	2026-11-05 11:30:59.222-03	2026-11-04 11:30:59.222884-03	2026-11-04 11:30:59.222884-03	f2f142a8-f1fb-479d-b160-48bb9d989910
94086899-2589-4d30-8de5-cba01cb748d6	SC-202611-1037	fac07f84-7d16-40d9-9163-b0c4047ecb11	f4ee0157-8f78-471d-a44d-ab8303dde0a0	f4ee0157-8f78-471d-a44d-ab8303dde0a0	3de5a022-11b4-414d-92b0-9157e56abd52	\N	media	aberto	Arte para Placa Informativa da Recepção Central	Placa em acrílico 40x30cm com logotipo da Santa Casa e aviso de silêncio.	\N	\N	\N	\N	\N	2026-11-05 11:30:59.391-03	2026-11-04 11:30:59.392064-03	2026-11-04 11:30:59.392064-03	f2f142a8-f1fb-479d-b160-48bb9d989910
c114a70b-f0cd-4fcd-90ab-0bda39839390	SC-202611-1038	fac07f84-7d16-40d9-9163-b0c4047ecb11	f4ee0157-8f78-471d-a44d-ab8303dde0a0	f4ee0157-8f78-471d-a44d-ab8303dde0a0	3de5a022-11b4-414d-92b0-9157e56abd52	\N	media	aberto	Campanha de Vacinação da Gripe 2026	Descreva o material desejado: Banner para intranet, cartaz A3 e posts para telões.	\N	\N	\N	\N	\N	2026-11-05 11:30:59.415-03	2026-11-04 11:30:59.416161-03	2026-11-04 11:30:59.416161-03	f2f142a8-f1fb-479d-b160-48bb9d989910
45b0d382-1736-4a0d-ab9e-bfa3edceb12c	SC-202611-1039	6d083122-23ff-443d-82df-82d039bd15b9	f4ee0157-8f78-471d-a44d-ab8303dde0a0	8ffbf951-0c8b-4299-aba8-04c5ec226db5	3de5a022-11b4-414d-92b0-9157e56abd52	\N	alta	aberto	Erro ao abrir prontuário no SISHOS	Sistema travando na tela de triagem	10.0.1.20	\N	\N	\N	\N	2026-11-04 23:30:59.495-03	2026-11-04 11:30:59.496226-03	2026-11-04 11:30:59.496226-03	6b69b5e5-c3db-4340-8feb-ddd5673ea1b7
dbae17cc-71e4-4206-845c-5286913aa4fb	SC-202611-1040	771b1846-e214-4758-81bb-6c1e024e3580	f4ee0157-8f78-471d-a44d-ab8303dde0a0	8ffbf951-0c8b-4299-aba8-04c5ec226db5	3de5a022-11b4-414d-92b0-9157e56abd52	\N	media	aberto	Solicitação de Login — João da Silva	Solicitação de liberação de login e acessos aos sistemas:\n• Colaborador 1: João da Silva (R.E.: 99999) — Setor: Farmácia — Cargo: Atendente	\N	\N	\N	\N	\N	2026-11-05 11:30:59.509-03	2026-11-04 11:30:59.509843-03	2026-11-04 11:30:59.509843-03	6b69b5e5-c3db-4340-8feb-ddd5673ea1b7
a799d127-2a86-45ed-9828-80365cf4f358	SC-202611-1041	129278af-cbd0-435b-ae92-2051709f1a9b	f4ee0157-8f78-471d-a44d-ab8303dde0a0	a6753b7f-957b-48be-a434-aa6186881aeb	3de5a022-11b4-414d-92b0-9157e56abd52	\N	media	aberto	Vazamento na torneira do lavatório	Torneira do posto 2 vazando constantemente.	\N	\N	\N	\N	\N	2026-11-05 11:30:59.521-03	2026-11-04 11:30:59.52201-03	2026-11-04 11:30:59.52201-03	d96f9cd3-cea6-44ad-ae56-13d1ba0b2e56
c870ae27-fda3-4440-9318-447c456d8ac9	SC-202611-1042	fac07f84-7d16-40d9-9163-b0c4047ecb11	f4ee0157-8f78-471d-a44d-ab8303dde0a0	f4ee0157-8f78-471d-a44d-ab8303dde0a0	3de5a022-11b4-414d-92b0-9157e56abd52	\N	media	aberto	Solicitação de Cartaz Institucional Outubro Rosa	Arte para cartaz em formato A3 sobre prevenção.	\N	\N	\N	\N	\N	2026-11-05 11:33:24.001-03	2026-11-04 11:33:24.001864-03	2026-11-04 11:33:24.001864-03	f2f142a8-f1fb-479d-b160-48bb9d989910
a05fd76d-68f6-4a52-b198-bd45e6c61337	SC-202611-1043	fac07f84-7d16-40d9-9163-b0c4047ecb11	f4ee0157-8f78-471d-a44d-ab8303dde0a0	f4ee0157-8f78-471d-a44d-ab8303dde0a0	3de5a022-11b4-414d-92b0-9157e56abd52	\N	media	aberto	Arte para Placa Informativa da Recepção Central	Placa em acrílico 40x30cm com logotipo da Santa Casa e aviso de silêncio.	\N	\N	\N	\N	\N	2026-11-05 11:33:24.11-03	2026-11-04 11:33:24.111195-03	2026-11-04 11:33:24.111195-03	f2f142a8-f1fb-479d-b160-48bb9d989910
b0bbf4c6-80e9-4a9a-bf68-66ccd1556a57	SC-202611-1044	fac07f84-7d16-40d9-9163-b0c4047ecb11	f4ee0157-8f78-471d-a44d-ab8303dde0a0	f4ee0157-8f78-471d-a44d-ab8303dde0a0	3de5a022-11b4-414d-92b0-9157e56abd52	\N	media	aberto	Campanha de Vacinação da Gripe 2026	Descreva o material desejado: Banner para intranet, cartaz A3 e posts para telões.	\N	\N	\N	\N	\N	2026-11-05 11:33:24.129-03	2026-11-04 11:33:24.130107-03	2026-11-04 11:33:24.130107-03	f2f142a8-f1fb-479d-b160-48bb9d989910
57b56e30-837a-4963-a007-4ab28fff2511	SC-202611-1045	6d083122-23ff-443d-82df-82d039bd15b9	f4ee0157-8f78-471d-a44d-ab8303dde0a0	8ffbf951-0c8b-4299-aba8-04c5ec226db5	3de5a022-11b4-414d-92b0-9157e56abd52	\N	alta	aberto	Erro ao abrir prontuário no SISHOS	Sistema travando na tela de triagem	10.0.1.20	\N	\N	\N	\N	2026-11-04 23:33:24.192-03	2026-11-04 11:33:24.193185-03	2026-11-04 11:33:24.193185-03	6b69b5e5-c3db-4340-8feb-ddd5673ea1b7
4d962633-3fc1-45c7-87b8-dae11625c5db	SC-202611-1046	771b1846-e214-4758-81bb-6c1e024e3580	f4ee0157-8f78-471d-a44d-ab8303dde0a0	8ffbf951-0c8b-4299-aba8-04c5ec226db5	3de5a022-11b4-414d-92b0-9157e56abd52	\N	media	aberto	Solicitação de Login — João da Silva	Solicitação de liberação de login e acessos aos sistemas:\n• Colaborador 1: João da Silva (R.E.: 99999) — Setor: Farmácia — Cargo: Atendente	\N	\N	\N	\N	\N	2026-11-05 11:33:24.205-03	2026-11-04 11:33:24.205422-03	2026-11-04 11:33:24.205422-03	6b69b5e5-c3db-4340-8feb-ddd5673ea1b7
d5b5d921-3af1-42ac-aecc-721147007ced	SC-202611-1047	129278af-cbd0-435b-ae92-2051709f1a9b	f4ee0157-8f78-471d-a44d-ab8303dde0a0	a6753b7f-957b-48be-a434-aa6186881aeb	3de5a022-11b4-414d-92b0-9157e56abd52	\N	media	aberto	Vazamento na torneira do lavatório	Torneira do posto 2 vazando constantemente.	\N	\N	\N	\N	\N	2026-11-05 11:33:24.216-03	2026-11-04 11:33:24.21714-03	2026-11-04 11:33:24.21714-03	d96f9cd3-cea6-44ad-ae56-13d1ba0b2e56
2178dc19-e417-4456-8a80-436c8cf8fe33	SC-202611-1048	fac07f84-7d16-40d9-9163-b0c4047ecb11	f4ee0157-8f78-471d-a44d-ab8303dde0a0	f4ee0157-8f78-471d-a44d-ab8303dde0a0	3de5a022-11b4-414d-92b0-9157e56abd52	\N	media	aberto	Solicitação de Cartaz Institucional Outubro Rosa	Arte para cartaz em formato A3 sobre prevenção.	\N	\N	\N	\N	\N	2026-11-05 11:34:01.584-03	2026-11-04 11:34:01.585616-03	2026-11-04 11:34:01.585616-03	f2f142a8-f1fb-479d-b160-48bb9d989910
29ac690e-74b3-4f42-8e8d-eb513bcaceb0	SC-202611-1049	fac07f84-7d16-40d9-9163-b0c4047ecb11	f4ee0157-8f78-471d-a44d-ab8303dde0a0	f4ee0157-8f78-471d-a44d-ab8303dde0a0	3de5a022-11b4-414d-92b0-9157e56abd52	\N	media	aberto	Arte para Placa Informativa da Recepção Central	Placa em acrílico 40x30cm com logotipo da Santa Casa e aviso de silêncio.	\N	\N	\N	\N	\N	2026-11-05 11:34:01.739-03	2026-11-04 11:34:01.740245-03	2026-11-04 11:34:01.740245-03	f2f142a8-f1fb-479d-b160-48bb9d989910
d8deb138-3035-4b8e-930e-eb4977eabe5d	SC-202611-1050	fac07f84-7d16-40d9-9163-b0c4047ecb11	f4ee0157-8f78-471d-a44d-ab8303dde0a0	f4ee0157-8f78-471d-a44d-ab8303dde0a0	3de5a022-11b4-414d-92b0-9157e56abd52	\N	media	aberto	Campanha de Vacinação da Gripe 2026	Descreva o material desejado: Banner para intranet, cartaz A3 e posts para telões.	\N	\N	\N	\N	\N	2026-11-05 11:34:01.759-03	2026-11-04 11:34:01.760827-03	2026-11-04 11:34:01.760827-03	f2f142a8-f1fb-479d-b160-48bb9d989910
ba62b315-c3bd-47fd-9c6e-634729c3ae00	SC-202611-1051	6d083122-23ff-443d-82df-82d039bd15b9	f4ee0157-8f78-471d-a44d-ab8303dde0a0	8ffbf951-0c8b-4299-aba8-04c5ec226db5	3de5a022-11b4-414d-92b0-9157e56abd52	\N	alta	aberto	Erro ao abrir prontuário no SISHOS	Sistema travando na tela de triagem	10.0.1.20	\N	\N	\N	\N	2026-11-04 23:34:01.835-03	2026-11-04 11:34:01.836372-03	2026-11-04 11:34:01.836372-03	6b69b5e5-c3db-4340-8feb-ddd5673ea1b7
080b4ed3-e9d1-4f2a-89a5-1768c3d63434	SC-202611-1052	771b1846-e214-4758-81bb-6c1e024e3580	f4ee0157-8f78-471d-a44d-ab8303dde0a0	8ffbf951-0c8b-4299-aba8-04c5ec226db5	3de5a022-11b4-414d-92b0-9157e56abd52	\N	media	aberto	Solicitação de Login — João da Silva	Solicitação de liberação de login e acessos aos sistemas:\n• Colaborador 1: João da Silva (R.E.: 99999) — Setor: Farmácia — Cargo: Atendente	\N	\N	\N	\N	\N	2026-11-05 11:34:01.85-03	2026-11-04 11:34:01.851509-03	2026-11-04 11:34:01.851509-03	6b69b5e5-c3db-4340-8feb-ddd5673ea1b7
dda93b06-91c5-432a-b527-49157e68c09a	SC-202611-1053	129278af-cbd0-435b-ae92-2051709f1a9b	f4ee0157-8f78-471d-a44d-ab8303dde0a0	a6753b7f-957b-48be-a434-aa6186881aeb	3de5a022-11b4-414d-92b0-9157e56abd52	\N	media	aberto	Vazamento na torneira do lavatório	Torneira do posto 2 vazando constantemente.	\N	\N	\N	\N	\N	2026-11-05 11:34:01.863-03	2026-11-04 11:34:01.86466-03	2026-11-04 11:34:01.86466-03	d96f9cd3-cea6-44ad-ae56-13d1ba0b2e56
bd07b19f-b1f5-4806-bd26-5a4217afac4e	SC-202611-1054	fac07f84-7d16-40d9-9163-b0c4047ecb11	f4ee0157-8f78-471d-a44d-ab8303dde0a0	f4ee0157-8f78-471d-a44d-ab8303dde0a0	3de5a022-11b4-414d-92b0-9157e56abd52	\N	media	aberto	Solicitação de Cartaz Institucional Outubro Rosa	Arte para cartaz em formato A3 sobre prevenção.	\N	\N	\N	\N	\N	2026-11-05 11:35:14.675-03	2026-11-04 11:35:14.676233-03	2026-11-04 11:35:14.676233-03	f2f142a8-f1fb-479d-b160-48bb9d989910
6c803295-b079-4246-8192-0fc3e575e2df	SC-202611-1055	fac07f84-7d16-40d9-9163-b0c4047ecb11	f4ee0157-8f78-471d-a44d-ab8303dde0a0	f4ee0157-8f78-471d-a44d-ab8303dde0a0	3de5a022-11b4-414d-92b0-9157e56abd52	\N	media	aberto	Arte para Placa Informativa da Recepção Central	Placa em acrílico 40x30cm com logotipo da Santa Casa e aviso de silêncio.	\N	\N	\N	\N	\N	2026-11-05 11:35:14.825-03	2026-11-04 11:35:14.826251-03	2026-11-04 11:35:14.826251-03	f2f142a8-f1fb-479d-b160-48bb9d989910
7fd9dfaa-40f6-47e4-8a0c-d6abeec27e1e	SC-202611-1056	fac07f84-7d16-40d9-9163-b0c4047ecb11	f4ee0157-8f78-471d-a44d-ab8303dde0a0	f4ee0157-8f78-471d-a44d-ab8303dde0a0	3de5a022-11b4-414d-92b0-9157e56abd52	\N	media	aberto	Campanha de Vacinação da Gripe 2026	Descreva o material desejado: Banner para intranet, cartaz A3 e posts para telões.	\N	\N	\N	\N	\N	2026-11-05 11:35:14.849-03	2026-11-04 11:35:14.850226-03	2026-11-04 11:35:14.850226-03	f2f142a8-f1fb-479d-b160-48bb9d989910
e7ee80ea-4008-4142-bdf7-d87c95aef65d	SC-202611-1057	6d083122-23ff-443d-82df-82d039bd15b9	f4ee0157-8f78-471d-a44d-ab8303dde0a0	8ffbf951-0c8b-4299-aba8-04c5ec226db5	3de5a022-11b4-414d-92b0-9157e56abd52	\N	alta	aberto	Erro ao abrir prontuário no SISHOS	Sistema travando na tela de triagem	10.0.1.20	\N	\N	\N	\N	2026-11-04 23:35:14.942-03	2026-11-04 11:35:14.943539-03	2026-11-04 11:35:14.943539-03	6b69b5e5-c3db-4340-8feb-ddd5673ea1b7
8dc68c80-0693-4fe9-9d68-7d707e5b1555	SC-202611-1058	771b1846-e214-4758-81bb-6c1e024e3580	f4ee0157-8f78-471d-a44d-ab8303dde0a0	8ffbf951-0c8b-4299-aba8-04c5ec226db5	3de5a022-11b4-414d-92b0-9157e56abd52	\N	media	aberto	Solicitação de Login — João da Silva	Solicitação de liberação de login e acessos aos sistemas:\n• Colaborador 1: João da Silva (R.E.: 99999) — Setor: Farmácia — Cargo: Atendente	\N	\N	\N	\N	\N	2026-11-05 11:35:14.958-03	2026-11-04 11:35:14.959052-03	2026-11-04 11:35:14.959052-03	6b69b5e5-c3db-4340-8feb-ddd5673ea1b7
3454b7b9-deb9-4433-abc8-9057a9a17935	SC-202611-1059	129278af-cbd0-435b-ae92-2051709f1a9b	f4ee0157-8f78-471d-a44d-ab8303dde0a0	a6753b7f-957b-48be-a434-aa6186881aeb	3de5a022-11b4-414d-92b0-9157e56abd52	\N	media	aberto	Vazamento na torneira do lavatório	Torneira do posto 2 vazando constantemente.	\N	\N	\N	\N	\N	2026-11-05 11:35:14.971-03	2026-11-04 11:35:14.972284-03	2026-11-04 11:35:14.972284-03	d96f9cd3-cea6-44ad-ae56-13d1ba0b2e56
5f2f35e3-e397-40f4-a132-c7490f2bc5a8	SC-202611-1060	6d083122-23ff-443d-82df-82d039bd15b9	78afdcef-87c5-445f-adf8-21020028c85f	8ffbf951-0c8b-4299-aba8-04c5ec226db5	3de5a022-11b4-414d-92b0-9157e56abd52	\N	media	aberto	Chamado Teste Rejeição Opção Inativa	Tentativa de criar com opção desativada	\N	\N	\N	\N	\N	2026-11-05 00:05:49.454-03	2026-11-04 12:05:49.454697-03	2026-11-04 12:05:49.454697-03	6b69b5e5-c3db-4340-8feb-ddd5673ea1b7
1327bb17-6855-48c4-b761-e86d63d49f27	SC-202611-1061	6d083122-23ff-443d-82df-82d039bd15b9	78afdcef-87c5-445f-adf8-21020028c85f	8ffbf951-0c8b-4299-aba8-04c5ec226db5	3de5a022-11b4-414d-92b0-9157e56abd52	\N	media	aberto	Chamado Teste com Opção Dinâmica	Criando chamado com sistema_problema dinâmico	\N	\N	\N	\N	\N	2026-11-05 00:05:49.483-03	2026-11-04 12:05:49.483698-03	2026-11-04 12:05:49.483698-03	6b69b5e5-c3db-4340-8feb-ddd5673ea1b7
de32ae72-d088-4912-9c43-4e453b87d15f	SC-202611-1062	6d083122-23ff-443d-82df-82d039bd15b9	78afdcef-87c5-445f-adf8-21020028c85f	8ffbf951-0c8b-4299-aba8-04c5ec226db5	3de5a022-11b4-414d-92b0-9157e56abd52	\N	media	aberto	Chamado Teste Software Sem Sistema	Campo sistema_problema é opcional e foi omitido	\N	\N	\N	\N	\N	2026-11-05 00:05:49.515-03	2026-11-04 12:05:49.516023-03	2026-11-04 12:05:49.516023-03	6b69b5e5-c3db-4340-8feb-ddd5673ea1b7
452d643b-61d4-42fb-8194-37e473e01f07	SC-202611-1064	6d083122-23ff-443d-82df-82d039bd15b9	78afdcef-87c5-445f-adf8-21020028c85f	8ffbf951-0c8b-4299-aba8-04c5ec226db5	3de5a022-11b4-414d-92b0-9157e56abd52	\N	media	aberto	Chamado Teste Software Sem Sistema	Campo sistema_problema é opcional e foi omitido	\N	\N	\N	\N	\N	2026-11-05 00:08:00.284-03	2026-11-04 12:08:00.28439-03	2026-11-04 12:08:00.28439-03	6b69b5e5-c3db-4340-8feb-ddd5673ea1b7
31d6c13f-a2c4-41df-b20d-92fcf0f3e152	SC-202611-1067	6d083122-23ff-443d-82df-82d039bd15b9	83ebaaf6-5b33-4eb9-98fd-1faf29066475	8ffbf951-0c8b-4299-aba8-04c5ec226db5	42014cfb-de9c-4181-abfa-4ef34b2f4465	e1eaa64d-b091-414e-ac53-f442f7170db3	media	concluido	sem atalho jme	saiu atalho jme	0,10	atalho colocado pelo bat.	\N	2026-11-04 16:11:41.789364-03	2026-11-04 16:12:20.061776-03	2026-11-05 04:10:39.042-03	2026-11-04 16:10:39.043105-03	2026-11-04 16:12:20.061776-03	6b69b5e5-c3db-4340-8feb-ddd5673ea1b7
78ec6432-5c8a-47e2-8cca-2971c55e7d39	SC-202611-1068	771b1846-e214-4758-81bb-6c1e024e3580	379f2b01-b0b0-4b05-a986-ba7e11bdb43f	8ffbf951-0c8b-4299-aba8-04c5ec226db5	e1eaa64d-b091-414e-ac53-f442f7170db3	e1eaa64d-b091-414e-ac53-f442f7170db3	media	concluido	Solicitação de Login — maicon costa spitzer	Solicitação de liberação de login e acessos aos sistemas:\n• Colaborador 1: maicon costa spitzer (R.E.: 10974) — Setor: t.i — Cargo: analista	\N	login: maicons	\N	2026-11-24 13:46:54.881439-03	2026-11-24 13:46:58.121786-03	2026-11-25 13:46:10.976-03	2026-11-24 13:46:10.977066-03	2026-11-24 13:46:58.121786-03	6b69b5e5-c3db-4340-8feb-ddd5673ea1b7
\.


--
-- Data for Name: configuracoes; Type: TABLE DATA; Schema: public; Owner: mp_app
--

COPY public.configuracoes (id, chave, valor, descricao, updated_at) FROM stdin;
\.


--
-- Data for Name: equipes_atendimento; Type: TABLE DATA; Schema: public; Owner: mp_app
--

COPY public.equipes_atendimento (id, nome, setor_id, descricao, ativo, created_at, slug, gestor_id) FROM stdin;
6b69b5e5-c3db-4340-8feb-ddd5673ea1b7	Tecnologia da Informação	8ffbf951-0c8b-4299-aba8-04c5ec226db5	Equipe responsável pelo suporte a sistemas, redes, hardware e acessos	t	2026-10-26 08:31:24.423159-03	ti	\N
f2f142a8-f1fb-479d-b160-48bb9d989910	Comunicação e Marketing	f4ee0157-8f78-471d-a44d-ab8303dde0a0	Equipe responsável por divulgação institucional, materiais gráficos e campanhas	t	2026-11-03 14:33:01.818511-03	marketing	\N
d96f9cd3-cea6-44ad-ae56-13d1ba0b2e56	Manutenção	a6753b7f-957b-48be-a434-aa6186881aeb	Equipe responsável por reparos prediais, instalações elétricas, hidráulicas e mobiliário	t	2026-11-03 14:33:01.818511-03	manutencao	\N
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
1f2ac6dd-6d38-4122-b395-9b349a00d6bb	fac07f84-7d16-40d9-9163-b0c4047ecb11	Formulário de Comunicação e Marketing	Solicitações para a equipe de Comunicação e Marketing	1	t	2026-11-03 14:33:01.818511-03
e1b64d66-3e0a-4261-a1aa-e0e0606edefe	129278af-cbd0-435b-ae92-2051709f1a9b	Formulário de Manutenção	Solicitações de reparos e manutenção predial	1	t	2026-11-03 14:33:01.818511-03
\.


--
-- Data for Name: historico_chamados; Type: TABLE DATA; Schema: public; Owner: mp_app
--

COPY public.historico_chamados (id, chamado_id, usuario_id, acao, descricao, status_anterior, status_novo, created_at) FROM stdin;
1f02c89d-ea9f-4b50-8fd1-0baec4eeec93	ff28c045-644d-4f03-b29d-875dc9ba2650	3de5a022-11b4-414d-92b0-9157e56abd52	abertura	Chamado aberto pelo colaborador	\N	aberto	2026-11-03 14:58:58.975845-03
7b6db29f-f01f-4e72-a361-536ded35977f	78fb0deb-a742-4707-8e70-75646ff7f971	3de5a022-11b4-414d-92b0-9157e56abd52	abertura	Chamado aberto pelo colaborador	\N	aberto	2026-11-03 14:58:59.07111-03
f47338c5-7129-4357-9cf9-e885d4c99593	f352e109-a00b-4ce4-996e-cc6a542942c3	3de5a022-11b4-414d-92b0-9157e56abd52	abertura	Chamado aberto pelo colaborador	\N	aberto	2026-11-03 14:58:59.127023-03
2980a06e-3f67-4bb7-b0d8-bd414ac6f9d8	4f993171-13cb-43ca-b784-1dcb86e1975d	3de5a022-11b4-414d-92b0-9157e56abd52	abertura	Chamado aberto pelo colaborador	\N	aberto	2026-11-03 14:58:59.159085-03
3eeec7c8-43b8-4040-aa46-bdb088a1784b	9e608094-2ee8-40de-ac2d-1dd6edc0ef64	3de5a022-11b4-414d-92b0-9157e56abd52	abertura	Chamado aberto pelo colaborador	\N	aberto	2026-11-03 14:58:59.194007-03
6c683770-dee7-4877-abbf-c9a39cb56ccc	9296bf61-d9ac-4a91-a647-99e756bd0561	3de5a022-11b4-414d-92b0-9157e56abd52	abertura	Chamado aberto pelo colaborador	\N	aberto	2026-11-03 14:58:59.225098-03
d35a4a83-c5ba-4a00-a09a-90b57ff3154b	87752d9e-3edf-457b-82cc-c37e9dbffda4	3de5a022-11b4-414d-92b0-9157e56abd52	abertura	Chamado aberto pelo colaborador	\N	aberto	2026-11-03 14:58:59.264402-03
634c86f4-e8c3-44af-a889-a7f0754e28c9	ff28c045-644d-4f03-b29d-875dc9ba2650	e1eaa64d-b091-414e-ac53-f442f7170db3	atribuicao	Chamado assumido pelo atendente Maicon Spitzer	aberto	em_atendimento	2026-11-03 14:58:59.409797-03
4bb01376-faf1-4e8e-b8c8-ae61f15efa1c	574403d9-bfa1-4ed4-a5c7-ae2907793fad	7cfc09d5-3655-4260-b2a0-1cb90b881a88	abertura	Chamado aberto pelo colaborador	\N	aberto	2026-11-03 15:39:17.172091-03
39acd2f7-10b9-4358-a7b3-eb45c886a7eb	20f5ab36-fe05-4562-889f-257dba25025a	7cfc09d5-3655-4260-b2a0-1cb90b881a88	abertura	Chamado aberto pelo colaborador	\N	aberto	2026-11-03 15:40:04.881839-03
b6e2931c-1d82-4f64-a564-e5d599334f37	7565f941-43b0-4793-8590-af4bfeae8163	7cfc09d5-3655-4260-b2a0-1cb90b881a88	abertura	Chamado aberto pelo colaborador	\N	aberto	2026-11-03 15:40:53.235709-03
89131f71-f9cd-4217-a833-6c96340dc5ec	c2b331a6-3a95-4485-abb1-d3a83649fff0	7cfc09d5-3655-4260-b2a0-1cb90b881a88	abertura	Chamado aberto pelo colaborador	\N	aberto	2026-11-03 15:46:07.983219-03
139e1924-fbd0-4784-8e2f-0d3d900d4eef	e5866235-6a3c-4c00-beda-e8d097abfe97	7cfc09d5-3655-4260-b2a0-1cb90b881a88	abertura	Chamado aberto pelo colaborador	\N	aberto	2026-11-03 15:46:41.889873-03
f1cc9cd6-b7f5-4c68-8bce-482f4caf3cd0	c64b0635-882d-473f-bc31-d6d9435f220b	3de5a022-11b4-414d-92b0-9157e56abd52	abertura	Chamado aberto pelo colaborador	\N	aberto	2026-11-04 11:30:59.241451-03
df063527-a5cc-4791-a279-7e2de988fc7a	94086899-2589-4d30-8de5-cba01cb748d6	3de5a022-11b4-414d-92b0-9157e56abd52	abertura	Chamado aberto pelo colaborador	\N	aberto	2026-11-04 11:30:59.398366-03
1f3b8f40-7b86-44c7-bb59-8a6c00e3cdd8	c114a70b-f0cd-4fcd-90ab-0bda39839390	3de5a022-11b4-414d-92b0-9157e56abd52	abertura	Chamado aberto pelo colaborador	\N	aberto	2026-11-04 11:30:59.420842-03
5ed94074-d3e7-4a91-81a9-c67c0d1f6619	45b0d382-1736-4a0d-ab9e-bfa3edceb12c	3de5a022-11b4-414d-92b0-9157e56abd52	abertura	Chamado aberto pelo colaborador	\N	aberto	2026-11-04 11:30:59.499104-03
fb078fc2-6920-4503-b7ec-80e2f7f8c6e3	dbae17cc-71e4-4206-845c-5286913aa4fb	3de5a022-11b4-414d-92b0-9157e56abd52	abertura	Chamado aberto pelo colaborador	\N	aberto	2026-11-04 11:30:59.512211-03
52dcdf97-ceed-40bd-8a85-5f2fc72a892b	a799d127-2a86-45ed-9828-80365cf4f358	3de5a022-11b4-414d-92b0-9157e56abd52	abertura	Chamado aberto pelo colaborador	\N	aberto	2026-11-04 11:30:59.52353-03
5b526e5f-60ec-4003-9883-204edacc578c	c870ae27-fda3-4440-9318-447c456d8ac9	3de5a022-11b4-414d-92b0-9157e56abd52	abertura	Chamado aberto pelo colaborador	\N	aberto	2026-11-04 11:33:24.005667-03
ae3ff733-242b-4496-9561-2505804cd5c9	a05fd76d-68f6-4a52-b198-bd45e6c61337	3de5a022-11b4-414d-92b0-9157e56abd52	abertura	Chamado aberto pelo colaborador	\N	aberto	2026-11-04 11:33:24.114531-03
bafc62db-7eb6-46ad-b6fd-711320072c75	b0bbf4c6-80e9-4a9a-bf68-66ccd1556a57	3de5a022-11b4-414d-92b0-9157e56abd52	abertura	Chamado aberto pelo colaborador	\N	aberto	2026-11-04 11:33:24.134434-03
fc314966-c559-4173-b4c5-66209f161e3b	57b56e30-837a-4963-a007-4ab28fff2511	3de5a022-11b4-414d-92b0-9157e56abd52	abertura	Chamado aberto pelo colaborador	\N	aberto	2026-11-04 11:33:24.195806-03
d412a9df-ba2e-48ca-94e1-c79307d92b43	4d962633-3fc1-45c7-87b8-dae11625c5db	3de5a022-11b4-414d-92b0-9157e56abd52	abertura	Chamado aberto pelo colaborador	\N	aberto	2026-11-04 11:33:24.207547-03
3b3eabe0-37ec-4149-a3da-0dc702d5c181	d5b5d921-3af1-42ac-aecc-721147007ced	3de5a022-11b4-414d-92b0-9157e56abd52	abertura	Chamado aberto pelo colaborador	\N	aberto	2026-11-04 11:33:24.218705-03
983e7a5c-a5d8-4a78-b2ef-265174420a98	2178dc19-e417-4456-8a80-436c8cf8fe33	3de5a022-11b4-414d-92b0-9157e56abd52	abertura	Chamado aberto pelo colaborador	\N	aberto	2026-11-04 11:34:01.618806-03
c22f3d69-f795-437a-a15c-0c27c17b8003	29ac690e-74b3-4f42-8e8d-eb513bcaceb0	3de5a022-11b4-414d-92b0-9157e56abd52	abertura	Chamado aberto pelo colaborador	\N	aberto	2026-11-04 11:34:01.745911-03
b400bc73-4aeb-4563-927e-03323c67535b	d8deb138-3035-4b8e-930e-eb4977eabe5d	3de5a022-11b4-414d-92b0-9157e56abd52	abertura	Chamado aberto pelo colaborador	\N	aberto	2026-11-04 11:34:01.765648-03
372e7fb6-29a8-4fa1-9761-5bd8ea4862c2	ba62b315-c3bd-47fd-9c6e-634729c3ae00	3de5a022-11b4-414d-92b0-9157e56abd52	abertura	Chamado aberto pelo colaborador	\N	aberto	2026-11-04 11:34:01.839219-03
50274833-9190-4af4-a649-d272fe1771c7	080b4ed3-e9d1-4f2a-89a5-1768c3d63434	3de5a022-11b4-414d-92b0-9157e56abd52	abertura	Chamado aberto pelo colaborador	\N	aberto	2026-11-04 11:34:01.854195-03
66b82971-f422-48ea-a9cf-44e75ca7c117	dda93b06-91c5-432a-b527-49157e68c09a	3de5a022-11b4-414d-92b0-9157e56abd52	abertura	Chamado aberto pelo colaborador	\N	aberto	2026-11-04 11:34:01.86632-03
ca3d4e33-83c9-4f83-9536-0439c219c832	bd07b19f-b1f5-4806-bd26-5a4217afac4e	3de5a022-11b4-414d-92b0-9157e56abd52	abertura	Chamado aberto pelo colaborador	\N	aberto	2026-11-04 11:35:14.681676-03
1ccfe74b-7cf3-4a3f-8bcf-88620444c813	6c803295-b079-4246-8192-0fc3e575e2df	3de5a022-11b4-414d-92b0-9157e56abd52	abertura	Chamado aberto pelo colaborador	\N	aberto	2026-11-04 11:35:14.830971-03
8c55bc0e-de44-4ae8-a1a5-49033c3b7b58	7fd9dfaa-40f6-47e4-8a0c-d6abeec27e1e	3de5a022-11b4-414d-92b0-9157e56abd52	abertura	Chamado aberto pelo colaborador	\N	aberto	2026-11-04 11:35:14.856994-03
5fe14207-7f2a-41f7-bf6c-d4b5f9baee3d	e7ee80ea-4008-4142-bdf7-d87c95aef65d	3de5a022-11b4-414d-92b0-9157e56abd52	abertura	Chamado aberto pelo colaborador	\N	aberto	2026-11-04 11:35:14.946984-03
2db21f0a-cf67-4760-9933-dec8ab9501ad	8dc68c80-0693-4fe9-9d68-7d707e5b1555	3de5a022-11b4-414d-92b0-9157e56abd52	abertura	Chamado aberto pelo colaborador	\N	aberto	2026-11-04 11:35:14.961802-03
889b7848-e328-4edc-81d7-c01ed7251921	3454b7b9-deb9-4433-abc8-9057a9a17935	3de5a022-11b4-414d-92b0-9157e56abd52	abertura	Chamado aberto pelo colaborador	\N	aberto	2026-11-04 11:35:14.973953-03
0a48561d-b4c1-4c37-985d-45992f34044d	5f2f35e3-e397-40f4-a132-c7490f2bc5a8	3de5a022-11b4-414d-92b0-9157e56abd52	abertura	Chamado aberto pelo colaborador	\N	aberto	2026-11-04 12:05:49.458382-03
3c83401c-e42f-4130-9cff-ff8598546afa	1327bb17-6855-48c4-b761-e86d63d49f27	3de5a022-11b4-414d-92b0-9157e56abd52	abertura	Chamado aberto pelo colaborador	\N	aberto	2026-11-04 12:05:49.485611-03
c992c6be-2b7a-46aa-b599-a28742d0886c	de32ae72-d088-4912-9c43-4e453b87d15f	3de5a022-11b4-414d-92b0-9157e56abd52	abertura	Chamado aberto pelo colaborador	\N	aberto	2026-11-04 12:05:49.517412-03
0a41d3c6-fd53-43aa-81d8-a122e077bced	452d643b-61d4-42fb-8194-37e473e01f07	3de5a022-11b4-414d-92b0-9157e56abd52	abertura	Chamado aberto pelo colaborador	\N	aberto	2026-11-04 12:08:00.286753-03
410004e0-328b-42d7-98be-d89bd8fbe356	31d6c13f-a2c4-41df-b20d-92fcf0f3e152	42014cfb-de9c-4181-abfa-4ef34b2f4465	abertura	Chamado aberto pelo colaborador	\N	aberto	2026-11-04 16:10:39.047226-03
96fc5584-0015-42b6-9953-fc12e262f58f	31d6c13f-a2c4-41df-b20d-92fcf0f3e152	e1eaa64d-b091-414e-ac53-f442f7170db3	atribuicao	Chamado assumido pelo atendente Maicon Spitzer	aberto	em_atendimento	2026-11-04 16:11:20.867009-03
ce97b320-aa44-4f0c-a16d-09408751e22f	31d6c13f-a2c4-41df-b20d-92fcf0f3e152	e1eaa64d-b091-414e-ac53-f442f7170db3	resolucao	Chamado marcado como resolvido: atalho colocado pelo bat.	em_atendimento	resolvido	2026-11-04 16:11:41.79031-03
f2c9973c-cfe0-41da-9fb5-322fc03bc4a2	31d6c13f-a2c4-41df-b20d-92fcf0f3e152	42014cfb-de9c-4181-abfa-4ef34b2f4465	conclusao	Chamado confirmado e concluído pelo solicitante	resolvido	concluido	2026-11-04 16:12:20.066269-03
796e7ba1-124c-43ac-9065-a0830ab0f88e	78ec6432-5c8a-47e2-8cca-2971c55e7d39	e1eaa64d-b091-414e-ac53-f442f7170db3	abertura	Chamado aberto pelo colaborador	\N	aberto	2026-11-24 13:46:10.989559-03
fe4f3501-9320-42c3-bec7-88d9f0269ca7	78ec6432-5c8a-47e2-8cca-2971c55e7d39	e1eaa64d-b091-414e-ac53-f442f7170db3	atribuicao	Chamado assumido pelo atendente Maicon Spitzer	aberto	em_atendimento	2026-11-24 13:46:21.636886-03
2d7b03c9-2ab1-45c7-89c6-9fe63c12dcbe	78ec6432-5c8a-47e2-8cca-2971c55e7d39	e1eaa64d-b091-414e-ac53-f442f7170db3	resolucao	Chamado marcado como resolvido: login: maicons	em_atendimento	resolvido	2026-11-24 13:46:54.881932-03
28b8f387-813b-4544-920a-ab5f6e06f6fd	78ec6432-5c8a-47e2-8cca-2971c55e7d39	e1eaa64d-b091-414e-ac53-f442f7170db3	conclusao	Chamado confirmado e concluído pelo solicitante	resolvido	concluido	2026-11-24 13:46:58.124999-03
\.


--
-- Data for Name: historico_importacoes_ramais; Type: TABLE DATA; Schema: public; Owner: mp_app
--

COPY public.historico_importacoes_ramais (id, nome_arquivo, tamanho_bytes, total_registros, novos, alterados, removidos, usuario_id, dados_diff, created_at) FROM stdin;
7f0cfa9f-c8e2-4bbf-b87b-a4ad116d95ed	Lista de Ramal.pdf	\N	143	143	0	0	\N	\N	2026-11-04 15:11:59.402083-03
\.


--
-- Data for Name: mensagens_chamados; Type: TABLE DATA; Schema: public; Owner: mp_app
--

COPY public.mensagens_chamados (id, chamado_id, autor_id, conteudo, tipo, eh_nota_interna, lida, created_at) FROM stdin;
7cb6b873-d12b-4637-82b6-96a87f62fff8	ff28c045-644d-4f03-b29d-875dc9ba2650	3de5a022-11b4-414d-92b0-9157e56abd52	Sistema trava na tela de login após atualização	texto	f	t	2026-11-03 14:58:58.984564-03
002fcc54-93c5-4fbd-b9f2-e09199eb1751	78fb0deb-a742-4707-8e70-75646ff7f971	3de5a022-11b4-414d-92b0-9157e56abd52	Impressora do posto não puxa papel	texto	f	t	2026-11-03 14:58:59.072333-03
e52366d9-584e-4e07-b970-5cd54d4a7d95	f352e109-a00b-4ce4-996e-cc6a542942c3	3de5a022-11b4-414d-92b0-9157e56abd52	Solicitação de liberação de login e acessos aos sistemas:\n• Colaborador 1: Carlos Silva (R.E.: 99881) — Setor: Bloco Cirúrgico — Cargo: Enfermeiro	texto	f	t	2026-11-03 14:58:59.128236-03
601d4162-904f-4589-bcda-d230e82cfbd8	4f993171-13cb-43ca-b784-1dcb86e1975d	3de5a022-11b4-414d-92b0-9157e56abd52	ESPECIFICAÇÕES DO RELATÓRIO\n• Título do Relatório: Relatório Mensal de Cirurgias\n• Sistema ou Módulo de Origem dos Dados: SISHOS / Bloco\n\nO que é necessário para o relatório:\nExtração em Excel contendo cirurgias por médico\n\nFiltros Necessários:\nNenhum filtro específico informado	texto	f	t	2026-11-03 14:58:59.16048-03
680ebeb8-7ab3-40cd-b44e-493843500370	9e608094-2ee8-40de-ac2d-1dd6edc0ef64	3de5a022-11b4-414d-92b0-9157e56abd52	PROPOSTA DE NOVO SOFTWARE\n\nDescreva o Novo Software:\nSistema de triagem digital de leitos\n\nComo o Processo Funciona Atualmente:\nPlanilha manual impressa\n\nBenefícios Esperados para a Santa Casa:\nRedução de 40% no tempo de espera do leito	texto	f	t	2026-11-03 14:58:59.195102-03
b91f0951-ec41-4d8e-9b4a-3f5ee10dcd1b	9296bf61-d9ac-4a91-a647-99e756bd0561	3de5a022-11b4-414d-92b0-9157e56abd52	Descreva o que precisa ser realizado pela equipe de Comunicação e Marketing.	texto	f	t	2026-11-03 14:58:59.226185-03
eacda6d6-958a-4015-9d03-7462a35603f9	87752d9e-3edf-457b-82cc-c37e9dbffda4	3de5a022-11b4-414d-92b0-9157e56abd52	Descreva o problema encontrado e, se necessário, informe a localização exata do equipamento ou ambiente.	texto	f	t	2026-11-03 14:58:59.265338-03
f87763df-3318-42de-bc2c-5893b543743f	ff28c045-644d-4f03-b29d-875dc9ba2650	e1eaa64d-b091-414e-ac53-f442f7170db3	Atendimento assumido por Maicon Spitzer.	sistema	f	t	2026-11-03 14:58:59.410635-03
04f9fb41-afd0-47e7-893f-4bd598d423f6	9296bf61-d9ac-4a91-a647-99e756bd0561	3de5a022-11b4-414d-92b0-9157e56abd52	Olá equipe de Marketing, o formato desejado é PDF para impressão em A3.	texto	f	t	2026-11-03 14:58:59.517309-03
b57d3501-575e-4dff-9417-ebe6edce00f6	574403d9-bfa1-4ed4-a5c7-ae2907793fad	7cfc09d5-3655-4260-b2a0-1cb90b881a88	Liberar acesso a evoluções de pacientes ambulatorial.	texto	f	t	2026-11-03 15:39:17.175513-03
b4c00bee-d59d-4b9a-9312-2a48e3e39ace	20f5ab36-fe05-4562-889f-257dba25025a	7cfc09d5-3655-4260-b2a0-1cb90b881a88	COMPUTADOR DA RECEPÇÃO NAO QUER LIGAR.	texto	f	t	2026-11-03 15:40:04.883904-03
b9f64beb-8e77-4b41-b544-acdbf938d3af	7565f941-43b0-4793-8590-af4bfeae8163	7cfc09d5-3655-4260-b2a0-1cb90b881a88	Solicitação de liberação de login e acessos aos sistemas:\n• Colaborador 1: MAICON COSTA SPITZER (R.E.: 10974) — Setor: T.I — Cargo: analista adm	texto	f	t	2026-11-03 15:40:53.237411-03
9bafa8ab-650a-451a-9079-f80519aecf48	c2b331a6-3a95-4485-abb1-d3a83649fff0	7cfc09d5-3655-4260-b2a0-1cb90b881a88	preciso de uma arte para porta "BANCO DE SANGUE" em vermelho	texto	f	t	2026-11-03 15:46:07.984794-03
65017e50-888a-4981-8376-60737dba9c6c	e5866235-6a3c-4c00-beda-e8d097abfe97	7cfc09d5-3655-4260-b2a0-1cb90b881a88	ajustar ar condicionado pois o mesmo parou.	texto	f	t	2026-11-03 15:46:41.892912-03
0982ebe1-5e35-4656-992e-29764f49e74a	c64b0635-882d-473f-bc31-d6d9435f220b	3de5a022-11b4-414d-92b0-9157e56abd52	Arte para cartaz em formato A3 sobre prevenção.	texto	f	t	2026-11-04 11:30:59.247523-03
2c2814c6-2078-4627-b6bd-6130a6bdc3fe	94086899-2589-4d30-8de5-cba01cb748d6	3de5a022-11b4-414d-92b0-9157e56abd52	Placa em acrílico 40x30cm com logotipo da Santa Casa e aviso de silêncio.	texto	f	t	2026-11-04 11:30:59.399291-03
aa5da22c-bb4f-49b9-809e-392e2f872866	c114a70b-f0cd-4fcd-90ab-0bda39839390	3de5a022-11b4-414d-92b0-9157e56abd52	Descreva o material desejado: Banner para intranet, cartaz A3 e posts para telões.	texto	f	t	2026-11-04 11:30:59.421758-03
95405b3c-9f33-4ef0-83c8-915cb93cb09f	45b0d382-1736-4a0d-ab9e-bfa3edceb12c	3de5a022-11b4-414d-92b0-9157e56abd52	Sistema travando na tela de triagem	texto	f	t	2026-11-04 11:30:59.49998-03
f158c39b-6cca-4792-8089-3ac178e420dc	dbae17cc-71e4-4206-845c-5286913aa4fb	3de5a022-11b4-414d-92b0-9157e56abd52	Solicitação de liberação de login e acessos aos sistemas:\n• Colaborador 1: João da Silva (R.E.: 99999) — Setor: Farmácia — Cargo: Atendente	texto	f	t	2026-11-04 11:30:59.513234-03
b196933e-75eb-4495-826d-da23d60d76d7	a799d127-2a86-45ed-9828-80365cf4f358	3de5a022-11b4-414d-92b0-9157e56abd52	Torneira do posto 2 vazando constantemente.	texto	f	t	2026-11-04 11:30:59.524441-03
56a4e3f9-c111-4b07-8fcd-b2e26a682a38	c870ae27-fda3-4440-9318-447c456d8ac9	3de5a022-11b4-414d-92b0-9157e56abd52	Arte para cartaz em formato A3 sobre prevenção.	texto	f	t	2026-11-04 11:33:24.00894-03
39c532ed-bb3e-42fb-b12c-80dc966e1c03	a05fd76d-68f6-4a52-b198-bd45e6c61337	3de5a022-11b4-414d-92b0-9157e56abd52	Placa em acrílico 40x30cm com logotipo da Santa Casa e aviso de silêncio.	texto	f	t	2026-11-04 11:33:24.115377-03
4d934bb8-ce9b-4378-b5cb-e2346348609a	b0bbf4c6-80e9-4a9a-bf68-66ccd1556a57	3de5a022-11b4-414d-92b0-9157e56abd52	Descreva o material desejado: Banner para intranet, cartaz A3 e posts para telões.	texto	f	t	2026-11-04 11:33:24.135307-03
2b5fa2c0-c02a-4668-8f72-b141ea4fc560	57b56e30-837a-4963-a007-4ab28fff2511	3de5a022-11b4-414d-92b0-9157e56abd52	Sistema travando na tela de triagem	texto	f	t	2026-11-04 11:33:24.196689-03
2b761cc5-d7e9-46c4-a7a5-2417f1f0640c	4d962633-3fc1-45c7-87b8-dae11625c5db	3de5a022-11b4-414d-92b0-9157e56abd52	Solicitação de liberação de login e acessos aos sistemas:\n• Colaborador 1: João da Silva (R.E.: 99999) — Setor: Farmácia — Cargo: Atendente	texto	f	t	2026-11-04 11:33:24.208476-03
51395497-9201-47c7-bffd-5c39071af7a3	d5b5d921-3af1-42ac-aecc-721147007ced	3de5a022-11b4-414d-92b0-9157e56abd52	Torneira do posto 2 vazando constantemente.	texto	f	t	2026-11-04 11:33:24.219682-03
1ecd5333-4749-45a2-bf57-3c61bca244e9	2178dc19-e417-4456-8a80-436c8cf8fe33	3de5a022-11b4-414d-92b0-9157e56abd52	Arte para cartaz em formato A3 sobre prevenção.	texto	f	t	2026-11-04 11:34:01.622498-03
60154ee5-a2f4-42f3-af26-c395cbc19dcc	29ac690e-74b3-4f42-8e8d-eb513bcaceb0	3de5a022-11b4-414d-92b0-9157e56abd52	Placa em acrílico 40x30cm com logotipo da Santa Casa e aviso de silêncio.	texto	f	t	2026-11-04 11:34:01.74684-03
d68118e1-ddac-459f-bd99-b08f2d07a663	d8deb138-3035-4b8e-930e-eb4977eabe5d	3de5a022-11b4-414d-92b0-9157e56abd52	Descreva o material desejado: Banner para intranet, cartaz A3 e posts para telões.	texto	f	t	2026-11-04 11:34:01.766523-03
3f1e1b77-667c-4838-b5a6-cd18ac18715a	ba62b315-c3bd-47fd-9c6e-634729c3ae00	3de5a022-11b4-414d-92b0-9157e56abd52	Sistema travando na tela de triagem	texto	f	t	2026-11-04 11:34:01.840195-03
6377a27b-3597-4d20-9c0c-6ca3097392f9	080b4ed3-e9d1-4f2a-89a5-1768c3d63434	3de5a022-11b4-414d-92b0-9157e56abd52	Solicitação de liberação de login e acessos aos sistemas:\n• Colaborador 1: João da Silva (R.E.: 99999) — Setor: Farmácia — Cargo: Atendente	texto	f	t	2026-11-04 11:34:01.855272-03
c6e30c3b-fe39-42f1-8b09-e6fd807d5d30	dda93b06-91c5-432a-b527-49157e68c09a	3de5a022-11b4-414d-92b0-9157e56abd52	Torneira do posto 2 vazando constantemente.	texto	f	t	2026-11-04 11:34:01.867471-03
aa70979f-2e13-4fc6-9b4c-81c606239481	bd07b19f-b1f5-4806-bd26-5a4217afac4e	3de5a022-11b4-414d-92b0-9157e56abd52	Arte para cartaz em formato A3 sobre prevenção.	texto	f	t	2026-11-04 11:35:14.686576-03
1eaf62da-fbdd-4c91-b102-cf84b0fa7d6b	6c803295-b079-4246-8192-0fc3e575e2df	3de5a022-11b4-414d-92b0-9157e56abd52	Placa em acrílico 40x30cm com logotipo da Santa Casa e aviso de silêncio.	texto	f	t	2026-11-04 11:35:14.832288-03
d764c427-6bf0-4bda-bcba-bb707765000a	7fd9dfaa-40f6-47e4-8a0c-d6abeec27e1e	3de5a022-11b4-414d-92b0-9157e56abd52	Descreva o material desejado: Banner para intranet, cartaz A3 e posts para telões.	texto	f	t	2026-11-04 11:35:14.858186-03
9a09f5bc-396b-47ff-b3c1-873d37206c0e	e7ee80ea-4008-4142-bdf7-d87c95aef65d	3de5a022-11b4-414d-92b0-9157e56abd52	Sistema travando na tela de triagem	texto	f	t	2026-11-04 11:35:14.948219-03
a2098e84-622c-4418-b75e-aea8198d0dfb	8dc68c80-0693-4fe9-9d68-7d707e5b1555	3de5a022-11b4-414d-92b0-9157e56abd52	Solicitação de liberação de login e acessos aos sistemas:\n• Colaborador 1: João da Silva (R.E.: 99999) — Setor: Farmácia — Cargo: Atendente	texto	f	t	2026-11-04 11:35:14.96279-03
1cf83f1a-031e-41a8-b7c7-8af5259a6671	3454b7b9-deb9-4433-abc8-9057a9a17935	3de5a022-11b4-414d-92b0-9157e56abd52	Torneira do posto 2 vazando constantemente.	texto	f	t	2026-11-04 11:35:14.975057-03
84d834a3-e660-40aa-a8f7-075982f4edfd	5f2f35e3-e397-40f4-a132-c7490f2bc5a8	3de5a022-11b4-414d-92b0-9157e56abd52	Tentativa de criar com opção desativada	texto	f	t	2026-11-04 12:05:49.462488-03
b9f1a61d-b36b-40b0-a3fd-b4c952bafbc6	1327bb17-6855-48c4-b761-e86d63d49f27	3de5a022-11b4-414d-92b0-9157e56abd52	Criando chamado com sistema_problema dinâmico	texto	f	t	2026-11-04 12:05:49.486632-03
b491e76f-40f3-4c7b-9a39-aa4376e0fcc8	de32ae72-d088-4912-9c43-4e453b87d15f	3de5a022-11b4-414d-92b0-9157e56abd52	Campo sistema_problema é opcional e foi omitido	texto	f	t	2026-11-04 12:05:49.518321-03
73d94a93-16c1-4f0c-9157-fb6c22e4e0d1	452d643b-61d4-42fb-8194-37e473e01f07	3de5a022-11b4-414d-92b0-9157e56abd52	Campo sistema_problema é opcional e foi omitido	texto	f	t	2026-11-04 12:08:00.287734-03
2809e13f-d9d2-4c67-a09c-547480b54de6	31d6c13f-a2c4-41df-b20d-92fcf0f3e152	42014cfb-de9c-4181-abfa-4ef34b2f4465	saiu atalho jme	texto	f	t	2026-11-04 16:10:39.049204-03
e1384f0e-9980-4f49-9a5d-ff7f0a47b2ff	31d6c13f-a2c4-41df-b20d-92fcf0f3e152	e1eaa64d-b091-414e-ac53-f442f7170db3	Atendimento assumido por Maicon Spitzer.	sistema	f	t	2026-11-04 16:11:20.868531-03
9e8529b4-c3b7-4c49-bdcd-9e2657493042	31d6c13f-a2c4-41df-b20d-92fcf0f3e152	e1eaa64d-b091-414e-ac53-f442f7170db3	Solução registrada pelo atendente: atalho colocado pelo bat.\n\nPor favor, confirme se o problema foi resolvido.	sistema	f	t	2026-11-04 16:11:41.791217-03
6b3270e2-6ef3-4c38-a5ac-a1b06dc4c546	31d6c13f-a2c4-41df-b20d-92fcf0f3e152	e1eaa64d-b091-414e-ac53-f442f7170db3	atalho colocado	texto	f	t	2026-11-04 16:11:28.902541-03
abdba2e2-801f-408c-8abd-722f50b8b25e	78ec6432-5c8a-47e2-8cca-2971c55e7d39	e1eaa64d-b091-414e-ac53-f442f7170db3	Solicitação de liberação de login e acessos aos sistemas:\n• Colaborador 1: maicon costa spitzer (R.E.: 10974) — Setor: t.i — Cargo: analista	texto	f	t	2026-11-24 13:46:10.993963-03
e0f23a2f-4782-47f5-852f-5f40e220d1d0	78ec6432-5c8a-47e2-8cca-2971c55e7d39	e1eaa64d-b091-414e-ac53-f442f7170db3	Atendimento assumido por Maicon Spitzer.	sistema	f	t	2026-11-24 13:46:21.637769-03
2d550949-92bd-45fc-bf27-0a97b92b0906	78ec6432-5c8a-47e2-8cca-2971c55e7d39	e1eaa64d-b091-414e-ac53-f442f7170db3	login: maicons	texto	f	f	2026-11-24 13:46:43.347373-03
81c62419-f91d-492a-81e9-5ae06c2853c2	78ec6432-5c8a-47e2-8cca-2971c55e7d39	e1eaa64d-b091-414e-ac53-f442f7170db3	Solução registrada pelo atendente: login: maicons\n\nPor favor, confirme se o problema foi resolvido.	sistema	f	t	2026-11-24 13:46:54.882479-03
\.


--
-- Data for Name: notificacoes; Type: TABLE DATA; Schema: public; Owner: mp_app
--

COPY public.notificacoes (id, usuario_id, chamado_id, titulo, mensagem, tipo, lida, link, created_at) FROM stdin;
642b00ba-98d7-4df9-969b-31b1641134b8	bb70d913-9e9e-48a1-b07b-a744998f601a	ff28c045-644d-4f03-b29d-875dc9ba2650	Novo chamado aberto	Chamado SC-202611-1000 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/ff28c045-644d-4f03-b29d-875dc9ba2650	2026-11-03 14:58:58.98849-03
4b191222-8c93-4cbb-84bd-3b4ec1befe20	e1eaa64d-b091-414e-ac53-f442f7170db3	ff28c045-644d-4f03-b29d-875dc9ba2650	Novo chamado aberto	Chamado SC-202611-1000 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/ff28c045-644d-4f03-b29d-875dc9ba2650	2026-11-03 14:58:58.98849-03
413d1971-73d7-47bd-8cd7-8aa0ff3db575	0778a025-2b8a-4276-a036-b2b176e76e24	ff28c045-644d-4f03-b29d-875dc9ba2650	Novo chamado aberto	Chamado SC-202611-1000 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/ff28c045-644d-4f03-b29d-875dc9ba2650	2026-11-03 14:58:58.98849-03
af64aa3c-937f-4ad7-af09-1e610ebb90fd	bb70d913-9e9e-48a1-b07b-a744998f601a	78fb0deb-a742-4707-8e70-75646ff7f971	Novo chamado aberto	Chamado SC-202611-1001 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/78fb0deb-a742-4707-8e70-75646ff7f971	2026-11-03 14:58:59.073662-03
a88287f2-5b67-45b4-a735-ad292300bb35	e1eaa64d-b091-414e-ac53-f442f7170db3	78fb0deb-a742-4707-8e70-75646ff7f971	Novo chamado aberto	Chamado SC-202611-1001 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/78fb0deb-a742-4707-8e70-75646ff7f971	2026-11-03 14:58:59.073662-03
25b1210a-9e4f-446b-b00a-0d47e353f05a	0778a025-2b8a-4276-a036-b2b176e76e24	78fb0deb-a742-4707-8e70-75646ff7f971	Novo chamado aberto	Chamado SC-202611-1001 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/78fb0deb-a742-4707-8e70-75646ff7f971	2026-11-03 14:58:59.073662-03
89d403a6-2dee-4061-ae03-0ce49bac2a48	bb70d913-9e9e-48a1-b07b-a744998f601a	f352e109-a00b-4ce4-996e-cc6a542942c3	Novo chamado aberto	Chamado SC-202611-1002 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/f352e109-a00b-4ce4-996e-cc6a542942c3	2026-11-03 14:58:59.129457-03
1cfbadd1-7271-4ea9-be65-a2a4e844f270	e1eaa64d-b091-414e-ac53-f442f7170db3	f352e109-a00b-4ce4-996e-cc6a542942c3	Novo chamado aberto	Chamado SC-202611-1002 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/f352e109-a00b-4ce4-996e-cc6a542942c3	2026-11-03 14:58:59.129457-03
fd54829d-9858-4a9e-b252-819b97d3a991	0778a025-2b8a-4276-a036-b2b176e76e24	f352e109-a00b-4ce4-996e-cc6a542942c3	Novo chamado aberto	Chamado SC-202611-1002 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/f352e109-a00b-4ce4-996e-cc6a542942c3	2026-11-03 14:58:59.129457-03
a3c85c1a-89a0-4c66-b3c1-4dc5ad3b2ba4	bb70d913-9e9e-48a1-b07b-a744998f601a	4f993171-13cb-43ca-b784-1dcb86e1975d	Novo chamado aberto	Chamado SC-202611-1003 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/4f993171-13cb-43ca-b784-1dcb86e1975d	2026-11-03 14:58:59.161696-03
7a762810-75fc-4c31-9eaf-e6cc2fbfee05	e1eaa64d-b091-414e-ac53-f442f7170db3	4f993171-13cb-43ca-b784-1dcb86e1975d	Novo chamado aberto	Chamado SC-202611-1003 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/4f993171-13cb-43ca-b784-1dcb86e1975d	2026-11-03 14:58:59.161696-03
287cb5d3-a8a4-440c-af52-3e12b2833ba2	0778a025-2b8a-4276-a036-b2b176e76e24	4f993171-13cb-43ca-b784-1dcb86e1975d	Novo chamado aberto	Chamado SC-202611-1003 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/4f993171-13cb-43ca-b784-1dcb86e1975d	2026-11-03 14:58:59.161696-03
c1182824-2a41-417b-89d8-79354f4550ab	bb70d913-9e9e-48a1-b07b-a744998f601a	9e608094-2ee8-40de-ac2d-1dd6edc0ef64	Novo chamado aberto	Chamado SC-202611-1004 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/9e608094-2ee8-40de-ac2d-1dd6edc0ef64	2026-11-03 14:58:59.196188-03
6a21fb46-04d2-43b8-9e84-85334a9b57ad	e1eaa64d-b091-414e-ac53-f442f7170db3	9e608094-2ee8-40de-ac2d-1dd6edc0ef64	Novo chamado aberto	Chamado SC-202611-1004 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/9e608094-2ee8-40de-ac2d-1dd6edc0ef64	2026-11-03 14:58:59.196188-03
de5d7a3b-3dad-448e-a9f2-f51c62c03006	0778a025-2b8a-4276-a036-b2b176e76e24	9e608094-2ee8-40de-ac2d-1dd6edc0ef64	Novo chamado aberto	Chamado SC-202611-1004 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/9e608094-2ee8-40de-ac2d-1dd6edc0ef64	2026-11-03 14:58:59.196188-03
87e566d3-a374-4ed9-bd26-76c0739d950f	6873de4f-bb32-49d7-a9d2-f9cdbb004028	9296bf61-d9ac-4a91-a647-99e756bd0561	Novo chamado aberto	Chamado SC-202611-1005 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/9296bf61-d9ac-4a91-a647-99e756bd0561	2026-11-03 14:58:59.22718-03
ece6e69b-27c6-4a28-9ff5-69bcf40dd9b2	fb735ad6-9795-498a-82b9-7d31d5da13d8	87752d9e-3edf-457b-82cc-c37e9dbffda4	Novo chamado aberto	Chamado SC-202611-1006 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/87752d9e-3edf-457b-82cc-c37e9dbffda4	2026-11-03 14:58:59.266335-03
820011bc-2c4c-4770-9c8d-cb514fee7b95	3de5a022-11b4-414d-92b0-9157e56abd52	ff28c045-644d-4f03-b29d-875dc9ba2650	Atendente atribuído ao seu chamado	O atendente Maicon Spitzer assumiu o atendimento do seu chamado SC-202611-1000	tecnico_atribuido	f	/collaborator/tickets/ff28c045-644d-4f03-b29d-875dc9ba2650	2026-11-03 14:58:59.4115-03
b7784140-bb59-454d-afbc-aae88266379c	bb70d913-9e9e-48a1-b07b-a744998f601a	574403d9-bfa1-4ed4-a5c7-ae2907793fad	Novo chamado aberto	Chamado SC-202611-1007 foi aberto por LEANDRO BORBA DE OLIVEIRA	chamado_criado	f	/technician/tickets/574403d9-bfa1-4ed4-a5c7-ae2907793fad	2026-11-03 15:39:17.177624-03
63edec85-016c-4289-9938-e60626ce16f6	e1eaa64d-b091-414e-ac53-f442f7170db3	574403d9-bfa1-4ed4-a5c7-ae2907793fad	Novo chamado aberto	Chamado SC-202611-1007 foi aberto por LEANDRO BORBA DE OLIVEIRA	chamado_criado	f	/technician/tickets/574403d9-bfa1-4ed4-a5c7-ae2907793fad	2026-11-03 15:39:17.177624-03
a9fb6a23-6774-4ddf-9566-a68e47abf32f	0778a025-2b8a-4276-a036-b2b176e76e24	574403d9-bfa1-4ed4-a5c7-ae2907793fad	Novo chamado aberto	Chamado SC-202611-1007 foi aberto por LEANDRO BORBA DE OLIVEIRA	chamado_criado	f	/technician/tickets/574403d9-bfa1-4ed4-a5c7-ae2907793fad	2026-11-03 15:39:17.177624-03
34ada7e5-6b0f-4771-83f6-1a9ef8fb1901	bb70d913-9e9e-48a1-b07b-a744998f601a	20f5ab36-fe05-4562-889f-257dba25025a	Novo chamado aberto	Chamado SC-202611-1008 foi aberto por LEANDRO BORBA DE OLIVEIRA	chamado_criado	f	/technician/tickets/20f5ab36-fe05-4562-889f-257dba25025a	2026-11-03 15:40:04.885707-03
e884035a-e379-4ab2-806a-db46e721cec5	e1eaa64d-b091-414e-ac53-f442f7170db3	20f5ab36-fe05-4562-889f-257dba25025a	Novo chamado aberto	Chamado SC-202611-1008 foi aberto por LEANDRO BORBA DE OLIVEIRA	chamado_criado	f	/technician/tickets/20f5ab36-fe05-4562-889f-257dba25025a	2026-11-03 15:40:04.885707-03
68dadcb3-7e10-417a-a8b2-ccd26a6c9d6b	0778a025-2b8a-4276-a036-b2b176e76e24	20f5ab36-fe05-4562-889f-257dba25025a	Novo chamado aberto	Chamado SC-202611-1008 foi aberto por LEANDRO BORBA DE OLIVEIRA	chamado_criado	f	/technician/tickets/20f5ab36-fe05-4562-889f-257dba25025a	2026-11-03 15:40:04.885707-03
bc8d349b-39f6-4817-9ba0-20db60dfd9b0	bb70d913-9e9e-48a1-b07b-a744998f601a	7565f941-43b0-4793-8590-af4bfeae8163	Novo chamado aberto	Chamado SC-202611-1009 foi aberto por LEANDRO BORBA DE OLIVEIRA	chamado_criado	f	/technician/tickets/7565f941-43b0-4793-8590-af4bfeae8163	2026-11-03 15:40:53.238757-03
79c36d77-8b06-4014-88bb-fbf025519c06	e1eaa64d-b091-414e-ac53-f442f7170db3	7565f941-43b0-4793-8590-af4bfeae8163	Novo chamado aberto	Chamado SC-202611-1009 foi aberto por LEANDRO BORBA DE OLIVEIRA	chamado_criado	f	/technician/tickets/7565f941-43b0-4793-8590-af4bfeae8163	2026-11-03 15:40:53.238757-03
170b3a55-5ecc-41b1-9221-7ba6d6cadddd	0778a025-2b8a-4276-a036-b2b176e76e24	7565f941-43b0-4793-8590-af4bfeae8163	Novo chamado aberto	Chamado SC-202611-1009 foi aberto por LEANDRO BORBA DE OLIVEIRA	chamado_criado	f	/technician/tickets/7565f941-43b0-4793-8590-af4bfeae8163	2026-11-03 15:40:53.238757-03
f4c49456-e371-45fc-a66b-f080c29a1329	6873de4f-bb32-49d7-a9d2-f9cdbb004028	c2b331a6-3a95-4485-abb1-d3a83649fff0	Novo chamado aberto	Chamado SC-202611-1014 foi aberto por LEANDRO BORBA DE OLIVEIRA	chamado_criado	f	/technician/tickets/c2b331a6-3a95-4485-abb1-d3a83649fff0	2026-11-03 15:46:07.986735-03
4a4a8817-87b9-4bc6-92ef-de694a45d653	fb735ad6-9795-498a-82b9-7d31d5da13d8	e5866235-6a3c-4c00-beda-e8d097abfe97	Novo chamado aberto	Chamado SC-202611-1015 foi aberto por LEANDRO BORBA DE OLIVEIRA	chamado_criado	f	/technician/tickets/e5866235-6a3c-4c00-beda-e8d097abfe97	2026-11-03 15:46:41.895255-03
5dba30e6-d9c1-4114-83e9-7f3b51349718	6873de4f-bb32-49d7-a9d2-f9cdbb004028	c64b0635-882d-473f-bc31-d6d9435f220b	Novo chamado aberto	Chamado SC-202611-1036 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/c64b0635-882d-473f-bc31-d6d9435f220b	2026-11-04 11:30:59.252159-03
9b0f8d90-315d-4ff7-b174-76289874adaa	6873de4f-bb32-49d7-a9d2-f9cdbb004028	94086899-2589-4d30-8de5-cba01cb748d6	Novo chamado aberto	Chamado SC-202611-1037 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/94086899-2589-4d30-8de5-cba01cb748d6	2026-11-04 11:30:59.400203-03
2d5d21a7-05c3-4c62-a844-ef35314eb72e	6873de4f-bb32-49d7-a9d2-f9cdbb004028	c114a70b-f0cd-4fcd-90ab-0bda39839390	Novo chamado aberto	Chamado SC-202611-1038 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/c114a70b-f0cd-4fcd-90ab-0bda39839390	2026-11-04 11:30:59.424245-03
b9e955b0-50e2-4bd8-9120-9b3fa4b1663a	bb70d913-9e9e-48a1-b07b-a744998f601a	45b0d382-1736-4a0d-ab9e-bfa3edceb12c	Novo chamado aberto	Chamado SC-202611-1039 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/45b0d382-1736-4a0d-ab9e-bfa3edceb12c	2026-11-04 11:30:59.50082-03
046174ce-f99a-4ad4-afa1-09f03456afbf	e1eaa64d-b091-414e-ac53-f442f7170db3	45b0d382-1736-4a0d-ab9e-bfa3edceb12c	Novo chamado aberto	Chamado SC-202611-1039 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/45b0d382-1736-4a0d-ab9e-bfa3edceb12c	2026-11-04 11:30:59.50082-03
ced77e58-1b28-4274-8774-6d1464ebd1af	0778a025-2b8a-4276-a036-b2b176e76e24	45b0d382-1736-4a0d-ab9e-bfa3edceb12c	Novo chamado aberto	Chamado SC-202611-1039 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/45b0d382-1736-4a0d-ab9e-bfa3edceb12c	2026-11-04 11:30:59.50082-03
40f5341b-8e24-4041-9a5e-cc3ead0cb272	bb70d913-9e9e-48a1-b07b-a744998f601a	dbae17cc-71e4-4206-845c-5286913aa4fb	Novo chamado aberto	Chamado SC-202611-1040 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/dbae17cc-71e4-4206-845c-5286913aa4fb	2026-11-04 11:30:59.514274-03
306f875d-4c86-4993-85ab-fdc8ebfdc1d2	e1eaa64d-b091-414e-ac53-f442f7170db3	dbae17cc-71e4-4206-845c-5286913aa4fb	Novo chamado aberto	Chamado SC-202611-1040 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/dbae17cc-71e4-4206-845c-5286913aa4fb	2026-11-04 11:30:59.514274-03
b7cfc07d-6e95-495c-88f0-1444c5677c31	0778a025-2b8a-4276-a036-b2b176e76e24	dbae17cc-71e4-4206-845c-5286913aa4fb	Novo chamado aberto	Chamado SC-202611-1040 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/dbae17cc-71e4-4206-845c-5286913aa4fb	2026-11-04 11:30:59.514274-03
4b2fb3a4-5932-451c-a47a-a4e020feb4e0	fb735ad6-9795-498a-82b9-7d31d5da13d8	a799d127-2a86-45ed-9828-80365cf4f358	Novo chamado aberto	Chamado SC-202611-1041 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/a799d127-2a86-45ed-9828-80365cf4f358	2026-11-04 11:30:59.525322-03
34566a4f-38a8-468b-b1dc-fe688c23f9ba	6873de4f-bb32-49d7-a9d2-f9cdbb004028	c870ae27-fda3-4440-9318-447c456d8ac9	Novo chamado aberto	Chamado SC-202611-1042 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/c870ae27-fda3-4440-9318-447c456d8ac9	2026-11-04 11:33:24.010586-03
924e6989-4762-41dc-8def-3f0d13625c29	6873de4f-bb32-49d7-a9d2-f9cdbb004028	a05fd76d-68f6-4a52-b198-bd45e6c61337	Novo chamado aberto	Chamado SC-202611-1043 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/a05fd76d-68f6-4a52-b198-bd45e6c61337	2026-11-04 11:33:24.116312-03
b815c1aa-084b-48b8-9971-157311060c75	6873de4f-bb32-49d7-a9d2-f9cdbb004028	b0bbf4c6-80e9-4a9a-bf68-66ccd1556a57	Novo chamado aberto	Chamado SC-202611-1044 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/b0bbf4c6-80e9-4a9a-bf68-66ccd1556a57	2026-11-04 11:33:24.13622-03
4ffa345f-ce44-40e0-aef3-6c16b4f2b80a	bb70d913-9e9e-48a1-b07b-a744998f601a	57b56e30-837a-4963-a007-4ab28fff2511	Novo chamado aberto	Chamado SC-202611-1045 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/57b56e30-837a-4963-a007-4ab28fff2511	2026-11-04 11:33:24.197606-03
81f5edac-7a1c-4f65-8f24-87b9bcb579e9	e1eaa64d-b091-414e-ac53-f442f7170db3	57b56e30-837a-4963-a007-4ab28fff2511	Novo chamado aberto	Chamado SC-202611-1045 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/57b56e30-837a-4963-a007-4ab28fff2511	2026-11-04 11:33:24.197606-03
07eebd07-f062-41c3-b8f7-e796a1f0794f	0778a025-2b8a-4276-a036-b2b176e76e24	57b56e30-837a-4963-a007-4ab28fff2511	Novo chamado aberto	Chamado SC-202611-1045 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/57b56e30-837a-4963-a007-4ab28fff2511	2026-11-04 11:33:24.197606-03
ae41b1c8-a994-4b44-908b-a41b74cc4aa8	bb70d913-9e9e-48a1-b07b-a744998f601a	4d962633-3fc1-45c7-87b8-dae11625c5db	Novo chamado aberto	Chamado SC-202611-1046 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/4d962633-3fc1-45c7-87b8-dae11625c5db	2026-11-04 11:33:24.209364-03
c5d9682d-68f3-4796-b480-0a91fa3e0050	e1eaa64d-b091-414e-ac53-f442f7170db3	4d962633-3fc1-45c7-87b8-dae11625c5db	Novo chamado aberto	Chamado SC-202611-1046 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/4d962633-3fc1-45c7-87b8-dae11625c5db	2026-11-04 11:33:24.209364-03
fae6c9b4-625e-432d-8d2e-ea0057a03fff	0778a025-2b8a-4276-a036-b2b176e76e24	4d962633-3fc1-45c7-87b8-dae11625c5db	Novo chamado aberto	Chamado SC-202611-1046 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/4d962633-3fc1-45c7-87b8-dae11625c5db	2026-11-04 11:33:24.209364-03
022c8d79-f394-484b-8d3b-c7abf348779f	fb735ad6-9795-498a-82b9-7d31d5da13d8	d5b5d921-3af1-42ac-aecc-721147007ced	Novo chamado aberto	Chamado SC-202611-1047 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/d5b5d921-3af1-42ac-aecc-721147007ced	2026-11-04 11:33:24.220567-03
5e69242f-ec26-4658-b28f-c2aceef1a83f	6873de4f-bb32-49d7-a9d2-f9cdbb004028	2178dc19-e417-4456-8a80-436c8cf8fe33	Novo chamado aberto	Chamado SC-202611-1048 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/2178dc19-e417-4456-8a80-436c8cf8fe33	2026-11-04 11:34:01.624451-03
cf4d3ecd-934e-4dde-a00d-4f3d2b7b5a5d	6873de4f-bb32-49d7-a9d2-f9cdbb004028	29ac690e-74b3-4f42-8e8d-eb513bcaceb0	Novo chamado aberto	Chamado SC-202611-1049 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/29ac690e-74b3-4f42-8e8d-eb513bcaceb0	2026-11-04 11:34:01.747729-03
63846e2b-e4ae-4185-9b42-1123314ae9fa	6873de4f-bb32-49d7-a9d2-f9cdbb004028	d8deb138-3035-4b8e-930e-eb4977eabe5d	Novo chamado aberto	Chamado SC-202611-1050 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/d8deb138-3035-4b8e-930e-eb4977eabe5d	2026-11-04 11:34:01.767312-03
3ab76d8e-b453-432a-8215-237349a60658	bb70d913-9e9e-48a1-b07b-a744998f601a	ba62b315-c3bd-47fd-9c6e-634729c3ae00	Novo chamado aberto	Chamado SC-202611-1051 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/ba62b315-c3bd-47fd-9c6e-634729c3ae00	2026-11-04 11:34:01.841138-03
9b065d8e-c900-4f7a-b460-528c2ddab6da	e1eaa64d-b091-414e-ac53-f442f7170db3	ba62b315-c3bd-47fd-9c6e-634729c3ae00	Novo chamado aberto	Chamado SC-202611-1051 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/ba62b315-c3bd-47fd-9c6e-634729c3ae00	2026-11-04 11:34:01.841138-03
8352399c-b441-43a8-9af8-40a47ce100bf	0778a025-2b8a-4276-a036-b2b176e76e24	ba62b315-c3bd-47fd-9c6e-634729c3ae00	Novo chamado aberto	Chamado SC-202611-1051 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/ba62b315-c3bd-47fd-9c6e-634729c3ae00	2026-11-04 11:34:01.841138-03
538306c8-840b-4a88-9900-7e8cb79cc5b1	bb70d913-9e9e-48a1-b07b-a744998f601a	080b4ed3-e9d1-4f2a-89a5-1768c3d63434	Novo chamado aberto	Chamado SC-202611-1052 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/080b4ed3-e9d1-4f2a-89a5-1768c3d63434	2026-11-04 11:34:01.856375-03
81fb750b-4da3-4126-8282-25ed1004c09c	e1eaa64d-b091-414e-ac53-f442f7170db3	080b4ed3-e9d1-4f2a-89a5-1768c3d63434	Novo chamado aberto	Chamado SC-202611-1052 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/080b4ed3-e9d1-4f2a-89a5-1768c3d63434	2026-11-04 11:34:01.856375-03
53177380-c26a-428e-bc22-cf2cb94eb33e	0778a025-2b8a-4276-a036-b2b176e76e24	080b4ed3-e9d1-4f2a-89a5-1768c3d63434	Novo chamado aberto	Chamado SC-202611-1052 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/080b4ed3-e9d1-4f2a-89a5-1768c3d63434	2026-11-04 11:34:01.856375-03
3aa5266b-1475-4061-a70a-4c50180b665f	fb735ad6-9795-498a-82b9-7d31d5da13d8	dda93b06-91c5-432a-b527-49157e68c09a	Novo chamado aberto	Chamado SC-202611-1053 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/dda93b06-91c5-432a-b527-49157e68c09a	2026-11-04 11:34:01.868469-03
82739631-55bc-48ee-b5a3-c7359a43db15	6873de4f-bb32-49d7-a9d2-f9cdbb004028	bd07b19f-b1f5-4806-bd26-5a4217afac4e	Novo chamado aberto	Chamado SC-202611-1054 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/bd07b19f-b1f5-4806-bd26-5a4217afac4e	2026-11-04 11:35:14.689855-03
25bd200f-367d-4805-846d-84dc157763e7	6873de4f-bb32-49d7-a9d2-f9cdbb004028	6c803295-b079-4246-8192-0fc3e575e2df	Novo chamado aberto	Chamado SC-202611-1055 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/6c803295-b079-4246-8192-0fc3e575e2df	2026-11-04 11:35:14.833337-03
a0442653-54cd-4483-8248-5b7176ddede0	6873de4f-bb32-49d7-a9d2-f9cdbb004028	7fd9dfaa-40f6-47e4-8a0c-d6abeec27e1e	Novo chamado aberto	Chamado SC-202611-1056 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/7fd9dfaa-40f6-47e4-8a0c-d6abeec27e1e	2026-11-04 11:35:14.859229-03
e84a89e5-f716-4375-b0be-f71346b7d84e	bb70d913-9e9e-48a1-b07b-a744998f601a	e7ee80ea-4008-4142-bdf7-d87c95aef65d	Novo chamado aberto	Chamado SC-202611-1057 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/e7ee80ea-4008-4142-bdf7-d87c95aef65d	2026-11-04 11:35:14.94932-03
3aef7c1c-4e71-4dde-8370-7c514d6f91e3	e1eaa64d-b091-414e-ac53-f442f7170db3	e7ee80ea-4008-4142-bdf7-d87c95aef65d	Novo chamado aberto	Chamado SC-202611-1057 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/e7ee80ea-4008-4142-bdf7-d87c95aef65d	2026-11-04 11:35:14.94932-03
909ef0a7-c129-4c40-8117-cb6bc7ee8a4e	0778a025-2b8a-4276-a036-b2b176e76e24	e7ee80ea-4008-4142-bdf7-d87c95aef65d	Novo chamado aberto	Chamado SC-202611-1057 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/e7ee80ea-4008-4142-bdf7-d87c95aef65d	2026-11-04 11:35:14.94932-03
ed451c13-fd3a-44d8-8759-3d5929370de8	bb70d913-9e9e-48a1-b07b-a744998f601a	8dc68c80-0693-4fe9-9d68-7d707e5b1555	Novo chamado aberto	Chamado SC-202611-1058 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/8dc68c80-0693-4fe9-9d68-7d707e5b1555	2026-11-04 11:35:14.963754-03
b12e5514-d742-4a7c-bc47-2a2407a561c5	e1eaa64d-b091-414e-ac53-f442f7170db3	8dc68c80-0693-4fe9-9d68-7d707e5b1555	Novo chamado aberto	Chamado SC-202611-1058 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/8dc68c80-0693-4fe9-9d68-7d707e5b1555	2026-11-04 11:35:14.963754-03
3f5d88c9-5036-4a4a-ae27-eff4f64f8b38	0778a025-2b8a-4276-a036-b2b176e76e24	8dc68c80-0693-4fe9-9d68-7d707e5b1555	Novo chamado aberto	Chamado SC-202611-1058 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/8dc68c80-0693-4fe9-9d68-7d707e5b1555	2026-11-04 11:35:14.963754-03
0e22b067-6b43-4fe1-b9ec-7d7cef5ecc84	fb735ad6-9795-498a-82b9-7d31d5da13d8	3454b7b9-deb9-4433-abc8-9057a9a17935	Novo chamado aberto	Chamado SC-202611-1059 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/3454b7b9-deb9-4433-abc8-9057a9a17935	2026-11-04 11:35:14.976054-03
ddc300cf-56a7-4f2d-9db7-672e11f38786	bb70d913-9e9e-48a1-b07b-a744998f601a	5f2f35e3-e397-40f4-a132-c7490f2bc5a8	Novo chamado aberto	Chamado SC-202611-1060 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/5f2f35e3-e397-40f4-a132-c7490f2bc5a8	2026-11-04 12:05:49.464548-03
1c212e27-8adb-4987-b1ae-5a5704584fb7	e1eaa64d-b091-414e-ac53-f442f7170db3	5f2f35e3-e397-40f4-a132-c7490f2bc5a8	Novo chamado aberto	Chamado SC-202611-1060 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/5f2f35e3-e397-40f4-a132-c7490f2bc5a8	2026-11-04 12:05:49.464548-03
62cd4e24-20de-458d-9393-c74a35e560f5	0778a025-2b8a-4276-a036-b2b176e76e24	5f2f35e3-e397-40f4-a132-c7490f2bc5a8	Novo chamado aberto	Chamado SC-202611-1060 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/5f2f35e3-e397-40f4-a132-c7490f2bc5a8	2026-11-04 12:05:49.464548-03
84da96da-d32b-4037-a9e4-38d6c527933a	bb70d913-9e9e-48a1-b07b-a744998f601a	1327bb17-6855-48c4-b761-e86d63d49f27	Novo chamado aberto	Chamado SC-202611-1061 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/1327bb17-6855-48c4-b761-e86d63d49f27	2026-11-04 12:05:49.487855-03
130b403f-b2ad-4a73-a902-6890fabc3cef	e1eaa64d-b091-414e-ac53-f442f7170db3	1327bb17-6855-48c4-b761-e86d63d49f27	Novo chamado aberto	Chamado SC-202611-1061 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/1327bb17-6855-48c4-b761-e86d63d49f27	2026-11-04 12:05:49.487855-03
0ac9b494-0479-4381-877d-191187264333	0778a025-2b8a-4276-a036-b2b176e76e24	1327bb17-6855-48c4-b761-e86d63d49f27	Novo chamado aberto	Chamado SC-202611-1061 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/1327bb17-6855-48c4-b761-e86d63d49f27	2026-11-04 12:05:49.487855-03
f6a10655-1119-4635-a0cb-4fb78de9963d	bb70d913-9e9e-48a1-b07b-a744998f601a	de32ae72-d088-4912-9c43-4e453b87d15f	Novo chamado aberto	Chamado SC-202611-1062 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/de32ae72-d088-4912-9c43-4e453b87d15f	2026-11-04 12:05:49.519196-03
cef256b4-d991-4a5b-b9b9-54f1d6b23cd1	e1eaa64d-b091-414e-ac53-f442f7170db3	de32ae72-d088-4912-9c43-4e453b87d15f	Novo chamado aberto	Chamado SC-202611-1062 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/de32ae72-d088-4912-9c43-4e453b87d15f	2026-11-04 12:05:49.519196-03
50c953ba-0c8e-45e1-b5b3-be74c7a7c53d	0778a025-2b8a-4276-a036-b2b176e76e24	de32ae72-d088-4912-9c43-4e453b87d15f	Novo chamado aberto	Chamado SC-202611-1062 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/de32ae72-d088-4912-9c43-4e453b87d15f	2026-11-04 12:05:49.519196-03
42728235-638f-4922-b4c0-5de43e7269c9	bb70d913-9e9e-48a1-b07b-a744998f601a	452d643b-61d4-42fb-8194-37e473e01f07	Novo chamado aberto	Chamado SC-202611-1064 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/452d643b-61d4-42fb-8194-37e473e01f07	2026-11-04 12:08:00.28856-03
5f258f8c-bc27-477d-8429-9b1adc883c68	e1eaa64d-b091-414e-ac53-f442f7170db3	452d643b-61d4-42fb-8194-37e473e01f07	Novo chamado aberto	Chamado SC-202611-1064 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/452d643b-61d4-42fb-8194-37e473e01f07	2026-11-04 12:08:00.28856-03
0c2ec80a-7e44-44e2-8d7f-053ff80d02fb	0778a025-2b8a-4276-a036-b2b176e76e24	452d643b-61d4-42fb-8194-37e473e01f07	Novo chamado aberto	Chamado SC-202611-1064 foi aberto por Marina Santos	chamado_criado	f	/technician/tickets/452d643b-61d4-42fb-8194-37e473e01f07	2026-11-04 12:08:00.28856-03
1724ef6e-4058-4f4f-83e8-1cb71b3d9ded	bb70d913-9e9e-48a1-b07b-a744998f601a	31d6c13f-a2c4-41df-b20d-92fcf0f3e152	Novo chamado aberto	Chamado SC-202611-1067 foi aberto por ALEXANDRA PUCCINELLI ALVES	chamado_criado	f	/technician/tickets/31d6c13f-a2c4-41df-b20d-92fcf0f3e152	2026-11-04 16:10:39.050705-03
51c34a08-418d-4785-91f5-d0ae7795c70a	e1eaa64d-b091-414e-ac53-f442f7170db3	31d6c13f-a2c4-41df-b20d-92fcf0f3e152	Novo chamado aberto	Chamado SC-202611-1067 foi aberto por ALEXANDRA PUCCINELLI ALVES	chamado_criado	f	/technician/tickets/31d6c13f-a2c4-41df-b20d-92fcf0f3e152	2026-11-04 16:10:39.050705-03
1552a11a-0e80-4f6d-920a-1af7bc34b09d	0778a025-2b8a-4276-a036-b2b176e76e24	31d6c13f-a2c4-41df-b20d-92fcf0f3e152	Novo chamado aberto	Chamado SC-202611-1067 foi aberto por ALEXANDRA PUCCINELLI ALVES	chamado_criado	f	/technician/tickets/31d6c13f-a2c4-41df-b20d-92fcf0f3e152	2026-11-04 16:10:39.050705-03
b3b23638-854f-46e9-b165-cffca8081348	42014cfb-de9c-4181-abfa-4ef34b2f4465	31d6c13f-a2c4-41df-b20d-92fcf0f3e152	Atendente atribuído ao seu chamado	O atendente Maicon Spitzer assumiu o atendimento do seu chamado SC-202611-1067	tecnico_atribuido	f	/collaborator/tickets/31d6c13f-a2c4-41df-b20d-92fcf0f3e152	2026-11-04 16:11:20.870121-03
14867850-7e14-453e-90fe-0a77d5671e21	42014cfb-de9c-4181-abfa-4ef34b2f4465	31d6c13f-a2c4-41df-b20d-92fcf0f3e152	Nova mensagem no seu chamado	Maicon Spitzer enviou uma resposta no chamado SC-202611-1067	mensagem_recebida	f	/collaborator/tickets/31d6c13f-a2c4-41df-b20d-92fcf0f3e152	2026-11-04 16:11:28.904279-03
e9d00e6a-02f7-424d-a29c-ccafa85bc366	42014cfb-de9c-4181-abfa-4ef34b2f4465	31d6c13f-a2c4-41df-b20d-92fcf0f3e152	Seu chamado foi resolvido	O chamado SC-202611-1067 foi marcado como resolvido. Por favor, confira e confirme a conclusão.	chamado_resolvido	f	/collaborator/tickets/31d6c13f-a2c4-41df-b20d-92fcf0f3e152	2026-11-04 16:11:41.791886-03
415aea09-12fa-4cdc-b937-341ed13461ce	bb70d913-9e9e-48a1-b07b-a744998f601a	78ec6432-5c8a-47e2-8cca-2971c55e7d39	Novo chamado aberto	Chamado SC-202611-1068 foi aberto por Maicon Spitzer	chamado_criado	f	/technician/tickets/78ec6432-5c8a-47e2-8cca-2971c55e7d39	2026-11-24 13:46:10.998839-03
8afbd3da-7119-4475-8529-8eb2af3bbaba	0778a025-2b8a-4276-a036-b2b176e76e24	78ec6432-5c8a-47e2-8cca-2971c55e7d39	Novo chamado aberto	Chamado SC-202611-1068 foi aberto por Maicon Spitzer	chamado_criado	f	/technician/tickets/78ec6432-5c8a-47e2-8cca-2971c55e7d39	2026-11-24 13:46:10.998839-03
e209eaff-2a9c-4161-8872-d43a6b3b493d	e1eaa64d-b091-414e-ac53-f442f7170db3	78ec6432-5c8a-47e2-8cca-2971c55e7d39	Atendente atribuído ao seu chamado	O atendente Maicon Spitzer assumiu o atendimento do seu chamado SC-202611-1068	tecnico_atribuido	f	/collaborator/tickets/78ec6432-5c8a-47e2-8cca-2971c55e7d39	2026-11-24 13:46:21.638419-03
137c887a-136e-4e03-91ab-4552583ebff8	e1eaa64d-b091-414e-ac53-f442f7170db3	78ec6432-5c8a-47e2-8cca-2971c55e7d39	Seu chamado foi resolvido	O chamado SC-202611-1068 foi marcado como resolvido. Por favor, confira e confirme a conclusão.	chamado_resolvido	f	/collaborator/tickets/78ec6432-5c8a-47e2-8cca-2971c55e7d39	2026-11-24 13:46:54.882952-03
\.


--
-- Data for Name: opcoes_campo_formulario; Type: TABLE DATA; Schema: public; Owner: mp_app
--

COPY public.opcoes_campo_formulario (id, campo_id, nome, ordem, ativo, created_at, updated_at) FROM stdin;
8324145b-30b4-4844-8c74-4fbaf8616d1b	603f10e0-824a-4c1d-bc5b-8af4ac3b286c	SISHOS / PEP	1	t	2026-11-04 11:49:40.472842-03	2026-11-04 11:49:40.472842-03
ee266299-b5f1-4c67-96fb-f71440a8d331	603f10e0-824a-4c1d-bc5b-8af4ac3b286c	PEP Enfermagem	2	t	2026-11-04 11:49:40.472842-03	2026-11-04 11:49:40.472842-03
396c1437-92e3-4aa0-869f-3630d1466e2b	603f10e0-824a-4c1d-bc5b-8af4ac3b286c	Prontuário Eletrônico	3	t	2026-11-04 11:49:40.472842-03	2026-11-04 11:49:40.472842-03
e3dcd545-2a3c-4f81-bcbf-c98f26fa9b60	603f10e0-824a-4c1d-bc5b-8af4ac3b286c	Laboratório / PACS	4	t	2026-11-04 11:49:40.472842-03	2026-11-04 11:49:40.472842-03
54009a4a-9c2e-492d-b443-04dc0d92e04a	603f10e0-824a-4c1d-bc5b-8af4ac3b286c	Financeiro / Faturamento	5	t	2026-11-04 11:49:40.472842-03	2026-11-04 11:49:40.472842-03
7af7af9a-df8d-4bfb-ad1f-2925fba99f50	603f10e0-824a-4c1d-bc5b-8af4ac3b286c	Outro	6	t	2026-11-04 11:49:40.472842-03	2026-11-04 11:49:40.472842-03
c3db8a54-ac4c-4a9b-8616-398085bcea6e	19ccbe4e-d9c2-4cdb-9192-eb1b0a790aa5	Impressora Laser / Térmica	1	t	2026-11-04 11:49:40.472842-03	2026-11-04 11:49:40.472842-03
8accf898-d3f6-4d86-865f-07dc43d92ade	19ccbe4e-d9c2-4cdb-9192-eb1b0a790aa5	Computador / Monitor	2	t	2026-11-04 11:49:40.472842-03	2026-11-04 11:49:40.472842-03
a05afa37-de4a-436b-aacd-da0ab7bcaa49	19ccbe4e-d9c2-4cdb-9192-eb1b0a790aa5	Ponto de Rede / Sem Internet	3	t	2026-11-04 11:49:40.472842-03	2026-11-04 11:49:40.472842-03
d7b7c9d9-60e5-4e84-b11b-3e4aa8fb2b29	19ccbe4e-d9c2-4cdb-9192-eb1b0a790aa5	Telefone IP / Ramal	4	t	2026-11-04 11:49:40.472842-03	2026-11-04 11:49:40.472842-03
80f72277-a5fc-42ea-ac34-550f35d57241	19ccbe4e-d9c2-4cdb-9192-eb1b0a790aa5	Leitor de Código de Barras	5	t	2026-11-04 11:49:40.472842-03	2026-11-04 11:49:40.472842-03
6ac3f2b6-0e3c-456f-8f52-9cd97dd6c88d	19ccbe4e-d9c2-4cdb-9192-eb1b0a790aa5	No-Break / Estabilizador	6	t	2026-11-04 11:49:40.472842-03	2026-11-04 11:49:40.472842-03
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
-- Data for Name: ramais_internos; Type: TABLE DATA; Schema: public; Owner: mp_app
--

COPY public.ramais_internos (id, setor, descricao, ramal, observacoes, pagina_origem, ativo, created_at, updated_at) FROM stdin;
03a9e502-7b9e-4b14-baab-e68cf2ee3a41	Adm - Direção - Provedoria	\N	728	\N	1	t	2026-11-04 15:11:59.283477-03	2026-11-04 15:11:59.283477-03
5d23fea6-1179-4581-9e87-556d433f6c39	Copa - São Luíz	\N	857	\N	1	t	2026-11-04 15:11:59.28844-03	2026-11-04 15:11:59.28844-03
1c9bdd9e-eff5-4b83-9a26-315b7abfe9ef	Procardíaco	\N	727	\N	1	t	2026-11-04 15:11:59.289776-03	2026-11-04 15:11:59.289776-03
718f9bfe-849f-4b3c-a5ee-855dab8eff6a	Ambulatório - Recepção	\N	702	\N	1	t	2026-11-04 15:11:59.291045-03	2026-11-04 15:11:59.291045-03
4f4b3961-9ba7-4105-b521-4d882e63e213	Ensino Qualidade - COREME	\N	807	\N	1	t	2026-11-04 15:11:59.292056-03	2026-11-04 15:11:59.292056-03
7c6baa04-d7c8-40ee-991d-3fb7177c2ffb	Projetos	\N	741	\N	1	t	2026-11-04 15:11:59.293056-03	2026-11-04 15:11:59.293056-03
c97af2a7-2f3c-4a25-b64c-72937d630568	Ambulatório - Enfermagem	\N	557	\N	1	t	2026-11-04 15:11:59.294114-03	2026-11-04 15:11:59.294114-03
bcd020a3-a18c-41d5-bee1-fefbc1cb1dd3	Engenharia Clínica	\N	841	\N	1	t	2026-11-04 15:11:59.295278-03	2026-11-04 15:11:59.295278-03
9b7d25cd-1916-4179-9e57-62779f8fe7c6	Psicologia Hospitalar	\N	513	\N	1	t	2026-11-04 15:11:59.296278-03	2026-11-04 15:11:59.296278-03
b5374223-0e4c-488b-963b-ae776c434a23	Ana Nery - P.Enfermagem	\N	838	\N	1	t	2026-11-04 15:11:59.29713-03	2026-11-04 15:11:59.29713-03
2441d4ea-6a05-4da6-841c-8cdd81c6601f	Endoscopia/Colonoscopia	\N	737	\N	1	t	2026-11-04 15:11:59.298038-03	2026-11-04 15:11:59.298038-03
a3b30916-c075-4bf9-8715-a4dda9593e6b	Relacionamento Comercial	\N	724	\N	1	t	2026-11-04 15:11:59.298823-03	2026-11-04 15:11:59.298823-03
dfa3fbcc-64bf-4f01-8a33-b7255606e2a0	Anestesia	\N	891	\N	1	t	2026-11-04 15:11:59.299569-03	2026-11-04 15:11:59.299569-03
e1e74cd7-abc5-4e07-843e-1a85fce78dac	E-DOT (Doação de Órgãos)	\N	738	\N	1	t	2026-11-04 15:11:59.300319-03	2026-11-04 15:11:59.300319-03
df2444f4-0165-44eb-bb00-de51bfbba62c	Relacionamento Médico	\N	619	\N	1	t	2026-11-04 15:11:59.301141-03	2026-11-04 15:11:59.301141-03
45ef6683-838e-476d-8c61-84257da36a61	Auditório	\N	864	\N	1	t	2026-11-04 15:11:59.301895-03	2026-11-04 15:11:59.301895-03
0bebcd6b-ceb1-43f3-afae-472ce0d3a579	Farmácia	\N	713	\N	1	t	2026-11-04 15:11:59.302564-03	2026-11-04 15:11:59.302564-03
f0b0e69b-e323-451a-a57f-ce9d08e775e4	Sala de Pesquisa - Dr. Abrantes	\N	870	\N	1	t	2026-11-04 15:11:59.303267-03	2026-11-04 15:11:59.303267-03
bf67bacb-0859-4261-878a-9d724e8a312d	Auditoria - Médicos	\N	874	\N	1	t	2026-11-04 15:11:59.303991-03	2026-11-04 15:11:59.303991-03
2af866fe-052c-48a0-923a-f180586640dd	Farmácia Centro Cirúrgico	\N	813	\N	1	t	2026-11-04 15:11:59.304745-03	2026-11-04 15:11:59.304745-03
6096023f-576f-4262-84f8-a4fbeaf5c319	Sala de Reuniões	\N	649	\N	1	t	2026-11-04 15:11:59.305397-03	2026-11-04 15:11:59.305397-03
8f7aa82b-b928-4ab1-9c5e-dce823524f96	Banco de Sangue	\N	703 - 893	\N	1	t	2026-11-04 15:11:59.306095-03	2026-11-04 15:11:59.306095-03
da7e0f29-35cf-4956-96b3-f7fb58bfbe5f	Financeiro	\N	740	\N	1	t	2026-11-04 15:11:59.306738-03	2026-11-04 15:11:59.306738-03
2d7125fc-3dbd-4f58-9c68-0daa7e05ec78	SAME - Arquivo Hospitalar	\N	856	\N	1	t	2026-11-04 15:11:59.307429-03	2026-11-04 15:11:59.307429-03
88817b49-f87c-4b4a-bdd4-667128a9554f	Berçario	\N	806	\N	1	t	2026-11-04 15:11:59.308063-03	2026-11-04 15:11:59.308063-03
f9be779d-2af2-4c78-ba8d-247999a3df2d	Financeiro - Diretor	\N	748	\N	1	t	2026-11-04 15:11:59.308851-03	2026-11-04 15:11:59.308851-03
1e7b9d38-3974-4e4f-ba63-dc2ecd55005d	Santo Antônio	\N	842	\N	1	t	2026-11-04 15:11:59.309514-03	2026-11-04 15:11:59.309514-03
d2202d51-9fff-441f-af3d-cdec03e53d3e	Bom Conselho	\N	853	\N	1	t	2026-11-04 15:11:59.310204-03	2026-11-04 15:11:59.310204-03
0ff11ff6-b580-4f1b-8ccf-97d661070377	Financeiro - Gerente (Leandro)	\N	865	\N	1	t	2026-11-04 15:11:59.310883-03	2026-11-04 15:11:59.310883-03
b825862e-0b43-4390-b285-9e3321f31436	São Luíz	\N	861	\N	1	t	2026-11-04 15:11:59.311605-03	2026-11-04 15:11:59.311605-03
8797950f-b31a-49d0-b335-985e84eb85b7	Bom Conselho - Faturamento	\N	617	\N	1	t	2026-11-04 15:11:59.312227-03	2026-11-04 15:11:59.312227-03
4e10ec58-3f20-4c05-9af6-b9c61c16b55c	Fisioterapia	\N	502	\N	1	t	2026-11-04 15:11:59.312909-03	2026-11-04 15:11:59.312909-03
0d61fdc0-916d-4cc7-8f5e-e12d841f84c3	São Luíz - Faturamento	\N	835	\N	1	t	2026-11-04 15:11:59.313805-03	2026-11-04 15:11:59.313805-03
a07bd69c-b363-4411-9eeb-e254ed6c6837	Buco Maxilo Facial	\N	704	\N	1	t	2026-11-04 15:11:59.314486-03	2026-11-04 15:11:59.314486-03
5f629a20-b243-4755-b4bf-2a345fdee362	Gerente de Enfermagem	\N	833	\N	1	t	2026-11-04 15:11:59.315221-03	2026-11-04 15:11:59.315221-03
c3da8207-9eb0-457e-b804-70712e44be4d	São José 1 - Traumato Feminino	\N	508	\N	1	t	2026-11-04 15:11:59.315961-03	2026-11-04 15:11:59.315961-03
4820bd7a-f4fe-409a-8afa-c164b90e7b1d	Caixa	\N	849	\N	1	t	2026-11-04 15:11:59.316682-03	2026-11-04 15:11:59.316682-03
828c700d-eb9a-4e11-a686-edb7f61a9f49	Gerente Operacional (Bianca)	\N	828	\N	1	t	2026-11-04 15:11:59.318634-03	2026-11-04 15:11:59.318634-03
f4ef2347-f08d-4bcc-83c3-34a148eba08d	São Paulo	\N	873	\N	1	t	2026-11-04 15:11:59.319418-03	2026-11-04 15:11:59.319418-03
45aa35ad-c24a-47be-a51c-b82e5a5623e5	Capela	\N	809	\N	1	t	2026-11-04 15:11:59.320171-03	2026-11-04 15:11:59.320171-03
71257bd8-69c4-4205-899e-9ae059e2062d	Gestão de Pessoas - Gerência	\N	894	\N	1	t	2026-11-04 15:11:59.32096-03	2026-11-04 15:11:59.32096-03
7d14b70f-42ed-43cf-a615-b00f40fb2817	São Paulo - Faturamento	\N	503	\N	1	t	2026-11-04 15:11:59.321614-03	2026-11-04 15:11:59.321614-03
5b770f71-11f9-4931-81eb-df0c686e2246	CDI - Digitação	\N	518	\N	1	t	2026-11-04 15:11:59.322237-03	2026-11-04 15:11:59.322237-03
4b44f127-7787-4448-a2ce-4eec2f72a818	Gestão de Pessoas	\N	730	\N	1	t	2026-11-04 15:11:59.322943-03	2026-11-04 15:11:59.322943-03
233e8282-63c1-4497-91af-84e81ec0faba	SESMT	\N	805	\N	1	t	2026-11-04 15:11:59.323667-03	2026-11-04 15:11:59.323667-03
a522e277-4b1f-4c88-9494-097cbd57aa7f	CDI - Ergometria	\N	871	\N	1	t	2026-11-04 15:11:59.324285-03	2026-11-04 15:11:59.324285-03
fed5f626-294b-44c9-84ff-66b32050308c	Gestão de Pessoas	\N	852	\N	1	t	2026-11-04 15:11:59.325155-03	2026-11-04 15:11:59.325155-03
c0bccde7-bf9a-4729-b84f-7e91f03fe87b	SCIH / NVEH	\N	501	\N	1	t	2026-11-04 15:11:59.326181-03	2026-11-04 15:11:59.326181-03
2875170c-d396-4ce0-8572-fe16e0bc626e	CDI - marc. exames conv/ part	\N	732	\N	1	t	2026-11-04 15:11:59.326777-03	2026-11-04 15:11:59.326777-03
f82961c4-c64e-4455-bbe5-61c8337e8786	Grupo de Apoio - Mordomas	\N	867	\N	1	t	2026-11-04 15:11:59.327342-03	2026-11-04 15:11:59.327342-03
1b07a3c5-7cfc-4fcc-b318-eed6ecfc480a	Serviço de Educação de Enf.	\N	501	\N	1	t	2026-11-04 15:11:59.328017-03	2026-11-04 15:11:59.328017-03
ab77f269-eaf1-463e-9929-5ebc0a96c8e4	CDI - Raio-X - Recepção	\N	850	\N	1	t	2026-11-04 15:11:59.328646-03	2026-11-04 15:11:59.328646-03
eed4be25-f1d6-4de0-8788-bacb306ff3eb	Hemodiálise - Marcilio Dias	\N	705	\N	1	t	2026-11-04 15:11:59.329275-03	2026-11-04 15:11:59.329275-03
14db2449-466d-4d99-b5b6-cafeb03ae1c6	Serviço Social	\N	731	\N	1	t	2026-11-04 15:11:59.329892-03	2026-11-04 15:11:59.329892-03
8a022610-396e-413b-b81c-593eaad340f7	CDI - Raio-X - Técnico	\N	718	\N	1	t	2026-11-04 15:11:59.330534-03	2026-11-04 15:11:59.330534-03
36c6300d-641c-4a54-9ebb-570191fd1fba	Hemodiálise - Interno Santa Casa	\N	552	\N	1	t	2026-11-04 15:11:59.331212-03	2026-11-04 15:11:59.331212-03
42fd8a2f-8583-49e9-b860-802e44490998	Telefonista	\N	9 - 899	\N	1	t	2026-11-04 15:11:59.3318-03	2026-11-04 15:11:59.3318-03
67ed58f8-433d-4297-8f87-2a044cae6f7e	CDI - Recepção	\N	862	\N	1	t	2026-11-04 15:11:59.33235-03	2026-11-04 15:11:59.33235-03
e4980e3b-6a3b-4ac6-890f-24472666fbb1	Hemodinâmica - Recepção	\N	743	\N	1	t	2026-11-04 15:11:59.332986-03	2026-11-04 15:11:59.332986-03
5a786307-2c93-45c6-b028-8cc0fc03b480	Terapia Nutricional	\N	514	\N	1	t	2026-11-04 15:11:59.333573-03	2026-11-04 15:11:59.333573-03
e37f8a84-e3a8-4a90-be25-68e1eff08eb0	CDI - Ressonância Magnética	\N	879	\N	1	t	2026-11-04 15:11:59.334248-03	2026-11-04 15:11:59.334248-03
196377d9-a610-46a0-ad06-8fbfcd1ff8f4	Hemodinâmica - Interno	\N	895	\N	1	t	2026-11-04 15:11:59.334898-03	2026-11-04 15:11:59.334898-03
ce44757c-1af2-4162-b304-3deaa7232ec3	T.I (CPD)	\N	711	\N	1	t	2026-11-04 15:11:59.33554-03	2026-11-04 15:11:59.33554-03
9d5ccd9a-7633-47db-b214-ad1337fdeb24	CDI - Supervisão/ Faturamento	\N	520	\N	1	t	2026-11-04 15:11:59.336293-03	2026-11-04 15:11:59.336293-03
eebaf711-5a50-4d80-be3a-bde0bd149ca6	Higienização	\N	836	\N	1	t	2026-11-04 15:11:59.336984-03	2026-11-04 15:11:59.336984-03
6a9dcd8b-6c8d-44f0-b968-205796836908	Traumatologia - Marc. Cirurgia	\N	537	\N	1	t	2026-11-04 15:11:59.337618-03	2026-11-04 15:11:59.337618-03
3b17868d-712c-43ec-8f57-110297d30456	CDI - Tomografia	\N	550	\N	1	t	2026-11-04 15:11:59.338184-03	2026-11-04 15:11:59.338184-03
bf376ec4-6811-4bac-b5dd-ea77071e2ad1	Hotelaria	\N	868	\N	1	t	2026-11-04 15:11:59.338754-03	2026-11-04 15:11:59.338754-03
31699d87-6612-4f3d-ac65-f2f495a0a3d6	Traumatologia - Méd. Enf	\N	739	\N	1	t	2026-11-04 15:11:59.339289-03	2026-11-04 15:11:59.339289-03
17dabad3-a2d5-44aa-8670-d7fe4025ce00	CDI - Ultrassom	\N	719	\N	1	t	2026-11-04 15:11:59.339923-03	2026-11-04 15:11:59.339923-03
7f55b289-0b6e-417a-956e-890bbccb5b9b	Internação - Supervisão	\N	846	\N	1	t	2026-11-04 15:11:59.340611-03	2026-11-04 15:11:59.340611-03
4015ec2d-d4e1-440d-8adf-46243ef2fb09	Traumatologia - Recepção	\N	744	\N	1	t	2026-11-04 15:11:59.341319-03	2026-11-04 15:11:59.341319-03
ad674495-a3b8-45f1-ba7f-1e7c132c2e53	CDI - Ultrassom - Médicos	\N	655	\N	1	t	2026-11-04 15:11:59.342011-03	2026-11-04 15:11:59.342011-03
4f91fc62-20d0-4867-ae56-230cb6bf11a2	Internação - GERINT	\N	832	\N	1	t	2026-11-04 15:11:59.343297-03	2026-11-04 15:11:59.343297-03
fda97796-05ce-418c-8190-14aa57b2401f	Traumatologia Supervisão	\N	834	\N	1	t	2026-11-04 15:11:59.343938-03	2026-11-04 15:11:59.343938-03
ccdd6acb-44c8-451a-9375-5f57d8b4bd8a	Centro Obstétrico	\N	877	\N	1	t	2026-11-04 15:11:59.344648-03	2026-11-04 15:11:59.344648-03
9ce67b71-df23-47b0-a544-6501c8e983d2	Internação Convênios	\N	715 - 733	\N	1	t	2026-11-04 15:11:59.345482-03	2026-11-04 15:11:59.345482-03
68fd4a26-8623-496b-9d85-65fa2df4198b	Traumatologia Sup. Enf	\N	885	\N	1	t	2026-11-04 15:11:59.34616-03	2026-11-04 15:11:59.34616-03
7ffecde1-3648-4e33-8a5b-52220e1d0a97	Central de Autorizações	\N	742	\N	1	t	2026-11-04 15:11:59.346935-03	2026-11-04 15:11:59.346935-03
57c9c249-0381-4a04-9e31-ba081e674b88	Internação SUS	\N	716	\N	1	t	2026-11-04 15:11:59.350013-03	2026-11-04 15:11:59.350013-03
f4e274d1-34ae-4bf4-af45-4180c6fc2de2	Traumatologia / Residente	\N	641	\N	1	t	2026-11-04 15:11:59.351083-03	2026-11-04 15:11:59.351083-03
d32a9b47-6d72-474a-bb6c-189664ca36b7	Central de Diluições	\N	815	\N	1	t	2026-11-04 15:11:59.351961-03	2026-11-04 15:11:59.351961-03
3269bded-e116-416b-af51-6807de0aeb2c	Jurídico	\N	869	\N	1	t	2026-11-04 15:11:59.352715-03	2026-11-04 15:11:59.352715-03
00f7e9a2-8103-4c5f-b66b-0292b9d969ef	Central de Materiais	\N	890	\N	1	t	2026-11-04 15:11:59.354213-03	2026-11-04 15:11:59.354213-03
02f48977-d171-407e-af7e-5bf061d98030	Lab. Análises Clínicas	\N	717	\N	1	t	2026-11-04 15:11:59.354893-03	2026-11-04 15:11:59.354893-03
561042d6-7a56-4ce3-bf4c-c7a91a84ec0a	Central de Roupas	\N	817	\N	1	t	2026-11-04 15:11:59.356361-03	2026-11-04 15:11:59.356361-03
99400926-c1c9-4b39-9160-98c6cb8f0fb4	Laboratório Anatomia Pat.	\N	892	\N	1	t	2026-11-04 15:11:59.357133-03	2026-11-04 15:11:59.357133-03
2f36b30c-fd04-4f6b-ae72-22beab42882d	Centro Cirúrgico	\N	812	\N	1	t	2026-11-04 15:11:59.358692-03	2026-11-04 15:11:59.358692-03
6ac37289-3579-4e44-8d30-0d2e0eb1e793	Laboratório de Enfermagem	\N	514	\N	1	t	2026-11-04 15:11:59.359542-03	2026-11-04 15:11:59.359542-03
12692afe-1767-4dda-8b0e-d0d9fc19c290	Centro Cirúrgico - CME	\N	823	\N	1	t	2026-11-04 15:11:59.361175-03	2026-11-04 15:11:59.361175-03
aae7c505-8b34-46b8-b2cd-212226dab19f	Lavanderia / Costura	\N	837	\N	1	t	2026-11-04 15:11:59.361865-03	2026-11-04 15:11:59.361865-03
aeaa95c9-0966-4687-925d-b7bc8d37ac20	Centro Cirúrgico - Recepção	\N	706	\N	1	t	2026-11-04 15:11:59.362571-03	2026-11-04 15:11:59.362571-03
42a6ee8d-507d-4687-8e7f-f111a5f459ee	Lavanderia Supervisão	\N	545	\N	1	t	2026-11-04 15:11:59.363396-03	2026-11-04 15:11:59.363396-03
9f0b19a8-c6fb-47c8-b289-fb3d69a98d47	Centro Cirúrgico - Recuperação	\N	851	\N	1	t	2026-11-04 15:11:59.364241-03	2026-11-04 15:11:59.364241-03
f60eb414-7917-4e6e-ac1e-f49ff7258ace	Logistica e Suprimentos	\N	830	\N	1	t	2026-11-04 15:11:59.365287-03	2026-11-04 15:11:59.365287-03
fa52e0b8-b978-4d97-a1f0-299426f354a7	Centro Cirúrgico - Supervisão	\N	539	\N	1	t	2026-11-04 15:11:59.366402-03	2026-11-04 15:11:59.366402-03
c83babfd-3565-4891-ab30-5f3db62b5d37	Log. Suprimentos - Gerente	\N	830	\N	1	t	2026-11-04 15:11:59.367308-03	2026-11-04 15:11:59.367308-03
31a73fed-15c8-440b-a6cb-95ed9241bede	Centro Cirúrgico - Sala 10	\N	746	\N	1	t	2026-11-04 15:11:59.368352-03	2026-11-04 15:11:59.368352-03
265011f3-3695-4bf7-9fe7-275bfe751cd0	Manutenção	\N	821	\N	1	t	2026-11-04 15:11:59.369293-03	2026-11-04 15:11:59.369293-03
120baed2-9eb7-4c5c-b563-c7ec40ba526a	Centro Clínico	\N	619	\N	1	t	2026-11-04 15:11:59.370038-03	2026-11-04 15:11:59.370038-03
c0841590-fdeb-4081-9c69-78fd185113fd	Manutenção - Engenharia	\N	848	\N	1	t	2026-11-04 15:11:59.370719-03	2026-11-04 15:11:59.370719-03
8ad19d9b-c23d-4f7a-8a65-eeee9be65aa5	Centro Clínico	\N	729	\N	1	t	2026-11-04 15:11:59.371412-03	2026-11-04 15:11:59.371412-03
bd7ecaa3-a40f-49ed-a5a4-7346cd4cd062	Manutenção - Supervisão	\N	810	\N	1	t	2026-11-04 15:11:59.372221-03	2026-11-04 15:11:59.372221-03
6ea1218c-1580-4197-a704-13cd47da2c2a	Centro Clínico - call center	\N	714	\N	1	t	2026-11-04 15:11:59.372941-03	2026-11-04 15:11:59.372941-03
b4567b7f-1cff-4b87-8c99-b6d20e2e8b6f	Maternidade - Centro Obstetrico	\N	827	\N	1	t	2026-11-04 15:11:59.373742-03	2026-11-04 15:11:59.373742-03
130542bd-ffb4-4982-8cdc-0d0b1e58e96c	CERON - Oncologia	\N	725	\N	1	t	2026-11-04 15:11:59.375352-03	2026-11-04 15:11:59.375352-03
8143010e-d72e-4568-b5fb-a1995f4b106b	Maternidade - Administrativo	\N	511	\N	1	t	2026-11-04 15:11:59.375981-03	2026-11-04 15:11:59.375981-03
c775d7cb-64de-41c0-b294-49b35094e8e7	CERON - Serviço Social	\N	722	\N	1	t	2026-11-04 15:11:59.376626-03	2026-11-04 15:11:59.376626-03
22ed8570-5471-4b9b-a8f3-a5cf7ab0e7e5	Marcação de Cirurgia	\N	720	\N	1	t	2026-11-04 15:11:59.377271-03	2026-11-04 15:11:59.377271-03
d827bc73-07e3-4890-aa45-cab205074f78	Comercial - supervisão	\N	800	\N	1	t	2026-11-04 15:11:59.377871-03	2026-11-04 15:11:59.377871-03
ccc902c7-549d-4ae6-b83d-a144bce303df	Medianeira	\N	509 - 878	\N	1	t	2026-11-04 15:11:59.378649-03	2026-11-04 15:11:59.378649-03
ba8678a8-f2a8-4507-b86d-6bdf6cf7d543	Compras	\N	708	\N	1	t	2026-11-04 15:11:59.379336-03	2026-11-04 15:11:59.379336-03
56847c64-9185-4073-9dca-026b9a792f49	Medicina do Trabalho	\N	811	\N	1	t	2026-11-04 15:11:59.379984-03	2026-11-04 15:11:59.379984-03
95ee894f-c40e-4de6-a7a3-6edb354da6bc	Compras Coordenação	\N	708	\N	1	t	2026-11-04 15:11:59.380807-03	2026-11-04 15:11:59.380807-03
83ffb70c-3251-4748-bb52-04533bb58a34	Memorial	\N	829	\N	1	t	2026-11-04 15:11:59.381477-03	2026-11-04 15:11:59.381477-03
9e4c8229-aded-4365-8266-a8ce9cd088b4	Compras	\N	672	\N	1	t	2026-11-04 15:11:59.382196-03	2026-11-04 15:11:59.382196-03
1d12ba1b-701a-4bbe-9bf6-e84184c3f042	NIR - Regulação	\N	876	\N	1	t	2026-11-04 15:11:59.382917-03	2026-11-04 15:11:59.382917-03
131d21cc-18c0-406a-b09a-8e751165bcd8	Compras - OPME	\N	886	\N	1	t	2026-11-04 15:11:59.38364-03	2026-11-04 15:11:59.38364-03
ecbe1a93-bd1c-4c72-aa8e-8e3416fb25ea	Núcleo de Qualidade	\N	843	\N	1	t	2026-11-04 15:11:59.38451-03	2026-11-04 15:11:59.38451-03
fe1ac721-e40a-47a5-9845-94c10d8d8b9e	Comitê Ética e Pesquisa	\N	510	\N	1	t	2026-11-04 15:11:59.385447-03	2026-11-04 15:11:59.385447-03
cb7ec1b4-4de1-4162-9690-dfb9ad2aab91	Núcleo Segurança Paciente	\N	843	\N	1	t	2026-11-04 15:11:59.386324-03	2026-11-04 15:11:59.386324-03
58bed95c-3f81-423c-8b6b-bb9b25669939	Comunicação e Marketing	\N	528	\N	1	t	2026-11-04 15:11:59.387124-03	2026-11-04 15:11:59.387124-03
aa0a5863-b5dc-497c-ae55-82d3fefd97b0	Nutrição/Cozinha	\N	818	\N	1	t	2026-11-04 15:11:59.388023-03	2026-11-04 15:11:59.388023-03
efcbc263-3374-4ede-98ad-6be19982e6b4	Controladoria de Operações	\N	802	\N	1	t	2026-11-04 15:11:59.38886-03	2026-11-04 15:11:59.38886-03
86753bb8-c832-410a-8e72-5c82e8b32e0a	Nutrição Clínica	\N	863	\N	1	t	2026-11-04 15:11:59.3896-03	2026-11-04 15:11:59.3896-03
49c84548-8adc-4c26-afca-ecae0c35edbc	Contabilidade	\N	556 - 709	\N	1	t	2026-11-04 15:11:59.390376-03	2026-11-04 15:11:59.390376-03
f2a1b00e-7177-4c29-ac52-aeb4848768f0	Oftalmologia	\N	515	\N	1	t	2026-11-04 15:11:59.391145-03	2026-11-04 15:11:59.391145-03
baf92225-687e-413e-8e76-587ad204f0d2	Contas Médicas - Conv.	\N	710	\N	1	t	2026-11-04 15:11:59.392042-03	2026-11-04 15:11:59.392042-03
72a9f9bb-6746-4b3c-88db-d0ee9b51fe69	Ouvidoria	\N	507	\N	1	t	2026-11-04 15:11:59.393015-03	2026-11-04 15:11:59.393015-03
5420bb5e-7ee9-45cd-9f84-229df72d3e52	Contas Médicas - SUS	\N	831	\N	1	t	2026-11-04 15:11:59.393944-03	2026-11-04 15:11:59.393944-03
304166fd-63b4-49d1-aa94-e95f151337d6	Pronto Atendimento - Recepção	\N	721	\N	1	t	2026-11-04 15:11:59.394885-03	2026-11-04 15:11:59.394885-03
771e514e-ada8-4edc-8461-544ea9874f22	Coord. Apoio Hospitalar	\N	660	\N	1	t	2026-11-04 15:11:59.395818-03	2026-11-04 15:11:59.395818-03
5149190f-ac98-44d6-9575-1659d0033ad1	Pronto Atendimento - P. Enf.	\N	897	\N	1	t	2026-11-04 15:11:59.396558-03	2026-11-04 15:11:59.396558-03
d6722baa-9e53-4884-be45-90dcb6d14a8f	Coord. Serviço Enfermagem	\N	512	\N	1	t	2026-11-04 15:11:59.397416-03	2026-11-04 15:11:59.397416-03
2500bf8a-2bbc-4b0a-b2ec-2e427bf31386	Plantão Clínico	\N	676	\N	1	t	2026-11-04 15:11:59.398298-03	2026-11-04 15:11:59.398298-03
d03189f3-1afc-4f35-a031-0df443dca92f	Copa - Ana Nery	\N	872	\N	1	t	2026-11-04 15:11:59.399004-03	2026-11-04 15:11:59.399004-03
b5779895-aa70-4b4d-8933-fc1da0a43e8c	Portaria - Funcionários	\N	839	\N	1	t	2026-11-04 15:11:59.39977-03	2026-11-04 15:11:59.39977-03
577f5154-b355-4775-8692-6913cc67a535	Copa - Medianeira/Bom Conselho	\N	553	\N	1	t	2026-11-04 15:11:59.400532-03	2026-11-04 15:11:59.400532-03
a40f8a3b-0ca9-45fc-9457-a9e8a74966aa	Portaria	\N	726	\N	1	t	2026-11-04 15:11:59.401251-03	2026-11-04 15:53:17.502964-03
140562d6-cae3-488e-b1cd-e45753ba6a8d	UCTI	\N	734	\N	1	t	2026-11-04 15:11:59.353405-03	2026-11-04 15:53:39.387366-03
ddae24ea-593a-4454-b62a-cdf4fbc25a22	UTI	\N	541	\N	1	t	2026-11-04 15:11:59.355658-03	2026-11-04 15:53:48.471488-03
8576fe13-4096-4fad-9c50-235931f3d2fc	UTI 2	\N	749	\N	1	t	2026-11-04 15:11:59.357883-03	2026-11-04 15:53:57.653202-03
527bf489-ed17-484b-96df-298f1afb9363	UTI - Supervisão	\N	506	\N	1	t	2026-11-04 15:11:59.360323-03	2026-11-04 15:54:16.513206-03
\.


--
-- Data for Name: respostas_formulario; Type: TABLE DATA; Schema: public; Owner: mp_app
--

COPY public.respostas_formulario (id, chamado_id, dados, colaboradores_acesso, created_at) FROM stdin;
4389c87f-268d-4eef-bd84-b42cbcafa88b	f352e109-a00b-4ce4-996e-cc6a542942c3	{}	[{"re": "99881", "nome": "Carlos Silva", "cargo": "Enfermeiro", "setor": "Bloco Cirúrgico"}]	2026-11-03 14:58:59.121553-03
2150daf8-25aa-4406-806c-0d49e0fc65fa	4f993171-13cb-43ca-b784-1dcb86e1975d	{"sistema_origem": "SISHOS / Bloco", "titulo_relatorio": "Relatório Mensal de Cirurgias", "necessidades_relatorio": "Extração em Excel contendo cirurgias por médico"}	[]	2026-11-03 14:58:59.157997-03
2b5a4d74-5df1-470e-8e04-1356920e36c1	9e608094-2ee8-40de-ac2d-1dd6edc0ef64	{"processo_atual": "Planilha manual impressa", "descreva_software": "Sistema de triagem digital de leitos", "beneficios_esperados": "Redução de 40% no tempo de espera do leito"}	[]	2026-11-03 14:58:59.193031-03
d42d4f76-dd41-4811-8cc0-ec4a2551e092	574403d9-bfa1-4ed4-a5c7-ae2907793fad	{}	[]	2026-11-03 15:39:17.168365-03
ec0c7dfc-43d2-4665-8d5c-b7aba51e09d2	20f5ab36-fe05-4562-889f-257dba25025a	{"tipo_equipamento": "Computador / Monitor", "localizacao_exata": "primeiro da janela"}	[]	2026-11-03 15:40:04.879856-03
fe842e4f-7422-4449-9427-82ae26befc4c	7565f941-43b0-4793-8590-af4bfeae8163	{}	[{"re": "10974", "nome": "MAICON COSTA SPITZER", "cargo": "analista adm", "setor": "T.I"}]	2026-11-03 15:40:53.23319-03
b2d4bb1b-7f8b-47d0-baf9-206faf46a351	c2b331a6-3a95-4485-abb1-d3a83649fff0	{}	[]	2026-11-03 15:46:07.981625-03
5a46ea84-edbb-41bf-9c82-00cabda9da38	e5866235-6a3c-4c00-beda-e8d097abfe97	{}	[]	2026-11-03 15:46:41.887164-03
b84104fe-9d96-42e7-b75c-620054de5a6d	45b0d382-1736-4a0d-ab9e-bfa3edceb12c	{"sistema_problema": "SISHOS / PEP"}	[]	2026-11-04 11:30:59.497798-03
fa0fe16b-24f2-4aec-88a3-c1c06d0c1d4b	dbae17cc-71e4-4206-845c-5286913aa4fb	{}	[{"re": "99999", "nome": "João da Silva", "cargo": "Atendente", "setor": "Farmácia"}]	2026-11-04 11:30:59.511361-03
ea75b405-dfe1-4f3f-9c12-1fd2cde48318	57b56e30-837a-4963-a007-4ab28fff2511	{"sistema_problema": "SISHOS / PEP"}	[]	2026-11-04 11:33:24.194633-03
b4ecb7ea-7d25-495b-9215-2141efbb5ac3	4d962633-3fc1-45c7-87b8-dae11625c5db	{}	[{"re": "99999", "nome": "João da Silva", "cargo": "Atendente", "setor": "Farmácia"}]	2026-11-04 11:33:24.20682-03
edd6e5ac-f60e-422b-8375-ea018b6e211a	ba62b315-c3bd-47fd-9c6e-634729c3ae00	{"sistema_problema": "SISHOS / PEP"}	[]	2026-11-04 11:34:01.837928-03
d7b06d04-d942-47d6-8017-ec12498fff79	080b4ed3-e9d1-4f2a-89a5-1768c3d63434	{}	[{"re": "99999", "nome": "João da Silva", "cargo": "Atendente", "setor": "Farmácia"}]	2026-11-04 11:34:01.853261-03
b3552b94-0017-48a7-bf9b-52bc3e5dc519	e7ee80ea-4008-4142-bdf7-d87c95aef65d	{"sistema_problema": "SISHOS / PEP"}	[]	2026-11-04 11:35:14.945373-03
d9046cd0-7aa7-43db-ae51-fdc41843c83e	8dc68c80-0693-4fe9-9d68-7d707e5b1555	{}	[{"re": "99999", "nome": "João da Silva", "cargo": "Atendente", "setor": "Farmácia"}]	2026-11-04 11:35:14.960822-03
220475a4-eb67-48a2-95bd-9e2d615a923c	452d643b-61d4-42fb-8194-37e473e01f07	{}	[]	2026-11-04 12:08:00.285854-03
4fe302f2-98ac-4c88-88e3-481ee54fb3a7	31d6c13f-a2c4-41df-b20d-92fcf0f3e152	{"sistema_problema": "PEP Enfermagem"}	[]	2026-11-04 16:10:39.046268-03
e9720c77-65d9-407e-ba46-e732f2e36c1b	78ec6432-5c8a-47e2-8cca-2971c55e7d39	{}	[{"re": "10974", "nome": "maicon costa spitzer", "cargo": "analista", "setor": "t.i"}]	2026-11-24 13:46:10.988641-03
\.


--
-- Data for Name: setores; Type: TABLE DATA; Schema: public; Owner: mp_app
--

COPY public.setores (id, nome, sigla, eh_setor_atendimento, ativo, created_at, updated_at) FROM stdin;
f4ee0157-8f78-471d-a44d-ab8303dde0a0	COMUNICACOES E MARKETING	COMUNICACOES	t	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:51:26.542357-03
a6753b7f-957b-48be-a434-aa6186881aeb	MANUTENCAO	MANUTENCAO	t	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:50:56.474934-03
ac65c945-34df-4d3c-a30b-54a158e0018b	ADMINISTRACAO	ADMINISTRACAO	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
4772d367-e075-41b6-b3ca-cb716a10c3e4	ALMOXARIFADO	ALMOXARIFADO	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
64209f49-bcd4-4209-9a06-634ff527dae7	AMBULATORIO	AMBULATORIO	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
23830160-b27d-41b3-8a7e-520de6d18fec	ANA NERY	ANA_NERY	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
3b48a4e0-4db7-4727-8102-677d1e5a4cd1	BANCO DE SANGUE	BANCO_DE_SANGUE	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
83ebaaf6-5b33-4eb9-98fd-1faf29066475	BOM CONSELHO	BOM_CONSELHO	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
bf0f0398-32a5-42ce-82c4-d3d2d14588ce	C.D.I. - ADMINISTRACAO	C_D_I_ADMINISTRACAO	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
487584b2-6cfa-40c2-bf72-24683e57ec2d	CEMITERIO	CEMITERIO	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
11fbe8ee-366a-4427-bcc8-552655e093be	CENTRAL DE DILUICAO DE SANEANT	CENTRAL_DE_DILUICAO_DE_SANEANT	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
663ee023-2b7f-43bc-b151-aaf2ca15e95a	CENTRAL DE ESTERELIZACAO DE MATERIAIS	CENTRAL_DE_ESTERELIZACAO_DE_MATERIAIS	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
8649a0b5-4ed0-4463-ad48-ef910e32c4b9	CENTRAL DE MATERIAIS	CENTRAL_DE_MATERIAIS	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
8a0d94da-24e3-4230-adbd-d53df31f2ca2	LAVANDERIA	LAVANDERIA	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
78afdcef-87c5-445f-adf8-21020028c85f	CENTRO CIRURGICO	CENTRO_CIRURGICO	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
7807b8ff-15fa-4113-8ecf-17235e82cdfc	CHEFIA DE ENFERMAGEM	CHEFIA_DE_ENFERMAGEM	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
0968912f-9f18-4265-80fd-8a3e2183dbf0	CIDOTH	CIDOTH	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
cd9c7718-3c14-4c22-9def-8a26f3d066cc	COMPRAS - DIVISAO DE MATERIAIS	COMPRAS_DIVISAO_DE_MATERIAIS	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
29186b03-e9dd-4723-a32b-84e7431af262	CONTABILIDADE/FINANCEIRO	CONTABILIDADE_FINANCEIRO	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
92b8a7f4-e8b0-405f-838f-76b213522a15	CONTAS MEDICAS - CONVENIOS	CONTAS_MEDICAS_CONVENIOS	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
46393b44-4330-4d5d-9d5c-79df1843301b	CONTAS MEDICAS - SUS	CONTAS_MEDICAS_SUS	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
8287d174-9582-410c-ab0c-f737c436952e	CONTROLADORIA  DE OPERACOES	CONTROLADORIA_DE_OPERACOES	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
94b4adf5-2a83-4493-9e23-d0b5ba3585f4	COSTURA	COSTURA	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
feb703ce-f6d4-455a-bf1d-2019a963aae6	COZINHA / NUTRICAO / DIETETICA	COZINHA_NUTRICAO_DIETETICA	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
3aa3524b-7d41-4780-b078-01567ac12410	ELETROENCEFALOGRAMA	ELETROENCEFALOGRAMA	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
453b4c5c-7bc3-4798-9d9a-956a0aa3a538	ENSINO E PESQUISA - RESIDENCIA	ENSINO_E_PESQUISA_RESIDENCIA	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
30a7cea5-c781-4c04-8f37-2008f974f952	ESPACO CULTURAL	ESPACO_CULTURAL	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
6d1a413a-ef5f-45c5-b49a-aec9d93a0792	FARMACIA	FARMACIA	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
94631c8f-f206-498d-b4c8-059fa5dfdb8f	FARMACIA CENTRO CIRURGICO	FARMACIA_CENTRO_CIRURGICO	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
7dc02367-e35c-4a87-84e5-5953614a9c1f	HEMODIALISE-DOENCAS RENAIS	HEMODIALISE_DOENCAS_RENAIS	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
1e8c28dd-eff5-4bae-8428-e1eea24da442	HEMODINAMICA-SANTA CASA	HEMODINAMICA_SANTA_CASA	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
a22c261d-d0ca-448c-9e54-38f59bd9f6ef	HIGIENIZACAO	HIGIENIZACAO	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
8901a10e-778a-472d-b064-e59de9005412	HOTELARIA	HOTELARIA	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
c9a55dd8-6dad-44f4-b18b-e4d58cc39377	INTERNACOES CONVENIOS	INTERNACOES_CONVENIOS	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
b397c5a0-c5ad-46ac-8a7a-c90f6c09f81e	INTERNACOES SUS	INTERNACOES_SUS	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
35b8b795-e2f3-4ad3-b264-c4f769de5110	LABORATORIO ANALISES CLINICAS	LABORATORIO_ANALISES_CLINICAS	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
9bcec037-17c0-49d3-a1bb-540786043413	LABORATORIO ANATOMO PATOLOGICO	LABORATORIO_ANATOMO_PATOLOGICO	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
9f3ffaae-118e-4ffe-bcce-7b197af901ee	LACTARIO-DIETAS ENTERAIS/SUPLE	LACTARIO_DIETAS_ENTERAIS_SUPLE	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
9486eb10-f63b-4409-8ac9-72a2323107c0	MAMOGRAFIA	MAMOGRAFIA	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
0e5f50cd-35a3-4734-b96a-d4e8a8c82f72	MEDIANEIRA	MEDIANEIRA	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
43b0e6aa-25e6-46c2-8906-532db46d9c46	MEDICINA E SEGURANCA DO TRAB	MEDICINA_E_SEGURANCA_DO_TRAB	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
17dc0978-e8bd-4b95-9261-5fdb1c069313	MEDICINA NUCLEAR	MEDICINA_NUCLEAR	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
ec21b8d1-528e-4b43-af22-06e446c87e49	NHE-NUCLEO HOSPITALAR DE EPIDE	NHE_NUCLEO_HOSPITALAR_DE_EPIDE	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
21d7b35c-8d58-47f0-969e-25b7e957888d	OFICINA ELETROMEDICA	OFICINA_ELETROMEDICA	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
334d3f80-af76-4e62-9e82-f4377e364cf3	ONCOLOGIA QUIMIOTERAPIA	ONCOLOGIA_QUIMIOTERAPIA	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
129281ec-7451-4d23-9cb0-90d1bd3cf341	P.A. CENTRO CLINICO	P_A_CENTRO_CLINICO	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
a860adf9-16c2-47a8-86f6-52e62dcc1fd9	PORTARIAS	PORTARIAS	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
13198f34-9d71-4c04-a7ea-77187fb51834	PROJETOS	PROJETOS	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
317930ea-6ce9-481e-af9d-13db5589fd8b	PROVEDORIA	PROVEDORIA	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
8308727a-30bb-4432-89c3-7b7df33690f3	PSICOLOGIA CLINICA	PSICOLOGIA_CLINICA	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
f1865e69-3222-4aad-8bf0-54ed7dc27638	RAIO X	RAIO_X	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
0bfd6fc6-f81c-4a18-8a96-78057e74609f	RECUPERACAO	RECUPERACAO	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
50f6ba18-a098-47b5-962f-ee2b274ec37c	RECURSOS HUMANOS	RECURSOS_HUMANOS	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
c38759bf-18da-4fb3-92ec-f46226d068e8	RESSONANCIA MAGNETICA	RESSONANCIA_MAGNETICA	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
379f2b01-b0b0-4b05-a986-ba7e11bdb43f	SALA DE INTERCORRENCIA	SALA_DE_INTERCORRENCIA	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
6515cd25-b069-4b8d-83d1-b5c57d47ffd4	SALA DOS FUNCIONARIOS	SALA_DOS_FUNCIONARIOS	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
75fb7c76-c746-4c22-b27b-15ea5b8d3c0b	SAME	SAME	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
9d5eebe7-4b97-4ec7-8ba9-4515305af032	SANTO ANTONIO	SANTO_ANTONIO	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
f6b2ff0b-055c-47e9-b5dc-900a56af36ce	SAO JOSE - TRAUMATOLOGIA	SAO_JOSE_TRAUMATOLOGIA	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
35de5cb0-2a33-4bae-9282-3fc08ad947b6	SAO JOSE II - TRAUMATOLOGIA	SAO_JOSE_II_TRAUMATOLOGIA	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
adf54f5a-a00d-4906-a22e-a4f1ea108088	SAO LUIZ	SAO_LUIZ	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
44e124cd-0a20-4dfb-85a5-e52118658a3e	SAO LUIZ II	SAO_LUIZ_II	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
ec735416-ed81-46b1-9330-cdc49bba2662	SAO PAULO	SAO_PAULO	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
d988ed8f-6ee7-4176-8677-3faa0388a62e	SERVICO DE FISIOTERAPIA	SERVICO_DE_FISIOTERAPIA	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
bb5c7ec2-9483-4f36-8e3c-4a2e250338dc	SERVICO DE SELECAO E DESENVOLV	SERVICO_DE_SELECAO_E_DESENVOLV	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
52178866-c27b-4488-a0a4-62363589f793	SERVICO SOCIAL	SERVICO_SOCIAL	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
8f424f80-aa9f-490b-b0ac-ad2e929c5742	SETOR JURIDICO	SETOR_JURIDICO	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
ecc3741d-2400-4c4c-9d31-b34040d1973f	SUPERVISAO GERAL DE SERVICOS	SUPERVISAO_GERAL_DE_SERVICOS	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
87ed18ff-24a3-4b6d-9362-5765c1f8f9ae	TOMOGRAFIA	TOMOGRAFIA	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
741e30ce-5bb5-4463-9d62-feb5ec5dec5b	TRAUMATOLOGIA E ORTOPEDIA	TRAUMATOLOGIA_E_ORTOPEDIA	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
20befa4d-8cbb-4f71-862a-19cb0d51c82b	UCTI	UCTI	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
3bb9e015-cab2-4ffe-8a13-4cfccc2ca083	ULTRASSONOGRAFIA	ULTRASSONOGRAFIA	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
92f48efc-6273-475f-ac12-c1961683a433	UTI 2	UTI_2	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
34a49960-b182-44ba-be19-3f75d86ec6db	UTI GERAL	UTI_GERAL	f	t	2026-11-03 11:38:13.644845-03	2026-11-03 11:38:13.644845-03
8ffbf951-0c8b-4299-aba8-04c5ec226db5	TI - TECNOLOGIA DA INFORMACAO	TI_TECNOLOGIA_DA_INFORMACAO	t	t	2026-11-03 11:38:13.644845-03	2026-11-04 14:41:35.129709-03
\.


--
-- Data for Name: usuarios; Type: TABLE DATA; Schema: public; Owner: mp_app
--

COPY public.usuarios (id, nome, re, login, email, senha_hash, perfil_id, setor_id, ativo, pode_atender, cargo, telefone_ramal, avatar_url, created_at, updated_at, trocar_senha) FROM stdin;
f5d01ebe-bdc7-45c4-a8e0-fb1deb56141d	BRUNO BARROS SCHIMITHES	000002	brunoschimites	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	384a9efb-4181-4949-b5e7-ada7d10d85d5	f4ee0157-8f78-471d-a44d-ab8303dde0a0	t	t	\N	\N	\N	2026-11-03 15:28:29.643376-03	2026-11-24 14:15:21.993367-03	t
6873de4f-bb32-49d7-a9d2-f9cdbb004028	Rafael Pereira	00004	rafael	rafael@santacasadepelotas.com.br	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	384a9efb-4181-4949-b5e7-ada7d10d85d5	8ffbf951-0c8b-4299-aba8-04c5ec226db5	t	t	Assistente de T.I	\N	\N	2026-10-26 08:31:24.564152-03	2026-11-24 14:01:44.960757-03	t
813fb63d-2f3b-4380-82d6-8680b9f97b69	ALESSANDRA DIAS MEDEIROS	alessandradias	alessandradias	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
af9f030e-b317-4a13-933f-b46532500ade	CLEVISTON	cleviston	cleviston	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
3c72e49f-e9ef-490e-9594-2235b2badbfd	DECIO VALENTE RENCK	decio	decio	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
aa061bd9-cd29-44ac-9ab0-caaac4573bfe	JOAO LUIS MACHADO DA ROSA	joaoluis	joaoluis	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
97b9684c-d6d3-482f-bbea-5dc1533c9af0	LAURA MACHADO PY CRESPO	lauracrespo	lauracrespo	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
4a9200fc-4a85-4561-8ce2-d3eeed91a1e2	LUCAS SILVEIRA TELLES	lucass	lucass	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
f29d4a09-c168-45c5-baa0-1eda9d09612a	SAMANTA KERSTNER	samantak	samantak	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
cbad5051-6fed-41cc-bcea-c929bf3aed16	SEBASTIAO KAE	tiao	tiao	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
8ff5798c-21d9-4722-9173-6217779cde62	VIVIANE IACKS  BRITTO  PEREIRA	vivianepereira	vivianepereira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
e62de216-374f-4309-8a68-acf769378b19	VIVIANE SILVA DOS SANTOS	vivianesantos	vivianesantos	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
bb70d913-9e9e-48a1-b07b-a744998f601a	Administrador Master	00001	master.admin	master@santacasadepelotas.com.br	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	221860de-9ca6-4b33-abfc-21215480c61b	\N	t	t	Coordenador Geral de Sistemas	\N	\N	2026-10-26 08:31:24.549706-03	2026-11-24 14:01:44.960757-03	t
a9d710dc-5e5a-4915-aa9b-d2f6acf7760f	DANIEL ILHA CAMPOS	119922	danielc	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	384a9efb-4181-4949-b5e7-ada7d10d85d5	f4ee0157-8f78-471d-a44d-ab8303dde0a0	t	t	\N	\N	\N	2026-11-03 15:25:03.178393-03	2026-11-24 14:01:44.960757-03	t
7681fa8d-df14-496d-9e8f-d9c94acfb4e7	ABELARDO DE O. SOARES JUNIOR	abelardojunior	abelardojunior	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
013c2a5a-6cbb-41e6-8fcf-a0f9df32d232	ACHILES GENTILINI NETO	achilles	achilles	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
abc62df4-4d9b-4744-863e-8580bdb525ef	ADIR JOAO BAINY	adirbayny	adirbayny	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
86b2ae1e-211c-49db-a5ca-f57c605e5480	ADMILSON AFONSO PERES	admilson	admilson	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
57962eed-1533-48db-a44b-a8c01c541f5f	ADRIANA AFONSO CARDOSO	adrianacardoso	adrianacardoso	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
cc735f9e-db58-40d1-82a0-fe3bfe6947bc	ADRIANA B DE CARVALHO	adrianacarvalho	adrianacarvalho	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
67604d8e-d0e4-4f77-967c-c84ed7694c86	ADRIANA BARBOZA PEGLOW DE LIMA	adrianalima	adrianalima	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
06a00398-ac4f-4572-94a3-c0d55329e13e	ADRIANA C. RODRIGUES FERNANDES	adrianafe	adrianafe	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
271ff6fd-38d7-4840-a4b4-4a8cac81ffcb	ADRIANA DA SILVA SWENSON	adrianaswenson	adrianaswenson	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
a510d8ee-fdf8-4ebc-a998-2e6dfe9683e3	ADRIANA LETINA LOPES GOULART	adrianagoulart	adrianagoulart	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
94b18299-21c0-4432-a851-a73d6575e331	ADRIANA PEIXOTO DA SILVA	adrianasilva	adrianasilva	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
023cc7dd-6b90-4109-ad7d-a543f38784af	ADRIANA TAVARES DE LIMA	adrianatavares	adrianatavares	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
f61ace3d-707b-4555-9dbb-aad61f4d8f55	VIVIANE TRINDADE RUBIN	vivianet	vivianet	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
9ca7d250-4807-4352-8246-e9185c0de285	VIVIANE VIZIOLLI WASKIEWICZ	vivianew	vivianew	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
5382e6e1-1bac-4df7-8263-881d8ad08bdf	ADRIANE VARGAS CASTAGNO	adrianecastagno	adrianecastagno	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
139ec4e4-3f51-4f04-9ba7-84fadc32c93d	ADRIELE EICHHOLZ VIEIRA	adrielevieira	adrielevieira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
6503a096-c6ce-4f2e-9fdc-c4d7ead82c86	AGNES WILLE MEIWS	agnesmeiws	agnesmeiws	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
e2b7ea54-ac71-4d93-b1a8-c494df2dc2d8	ALAM DE OLIVEIRA RODRIGUES	alamrodrigues	alamrodrigues	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
1ea26558-e7ac-4b7e-aabb-549209eb4c1f	ALAN COSTA DOS SANTOS	alan	alan	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
d54fd293-255e-4354-b141-5185eba4f3fc	ALANA GOULART NORENBERG	alananorenberg	alananorenberg	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
2e9d7d50-a0d6-4b90-8e11-a0ca857a9cb9	ALBERTO LUIS ESPINOSA GARDANI	albertogardani	albertogardani	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
876f283e-3d01-4fb8-95a5-14f532fae7b8	ALBERTO ROLOFF KRUGER	alberto	alberto	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
6c8dc9cf-490c-4b18-924f-496698438f76	ALDOMIR ZUCHETTO	zucchetto	zucchetto	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
8b3b571a-7f1a-4443-b337-e57f819e4c53	ALESSANDRA B. SOARES SOUZA	alessandrasouza	alessandrasouza	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
e1eaa64d-b091-414e-ac53-f442f7170db3	Maicon Spitzer	10974	maicons	maicon@santacasadepelotas.com.br	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	384a9efb-4181-4949-b5e7-ada7d10d85d5	8ffbf951-0c8b-4299-aba8-04c5ec226db5	t	t	Analista de Desenvolvimento	\N	\N	2026-10-26 08:31:24.562418-03	2026-11-24 14:01:44.960757-03	t
42014cfb-de9c-4181-abfa-4ef34b2f4465	ALEXANDRA PUCCINELLI ALVES	alexandraalves	alexandraalves	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
fa1902f2-8da9-48dc-aef0-f40cbc7f2867	JULIO CESAR ROCHA	0000012	juliorocha	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	514da07c-6a7f-49cd-a222-b75f0f7cb62a	f4ee0157-8f78-471d-a44d-ab8303dde0a0	t	t	\N	\N	\N	2026-11-03 15:25:55.800935-03	2026-11-24 14:01:44.960757-03	t
0778a025-2b8a-4276-a036-b2b176e76e24	Gabriel Lang	8602	gabriel	gabriel@santacasadepelotas.com.br	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	514da07c-6a7f-49cd-a222-b75f0f7cb62a	8ffbf951-0c8b-4299-aba8-04c5ec226db5	t	t	Gerente de T.I	\N	\N	2026-10-26 08:31:24.559922-03	2026-11-24 14:01:44.960757-03	t
3de5a022-11b4-414d-92b0-9157e56abd52	Marina Santos	00010	marina.santos	marina.santos@santacasadepelotas.com.br	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	78afdcef-87c5-445f-adf8-21020028c85f	t	f	Enfermeira Assistencial Chefe	\N	\N	2026-10-26 08:31:24.56745-03	2026-11-24 14:01:44.960757-03	t
6b745987-33c1-456b-b7ce-a814a9e69811	LUIS GABRIEL CARRILHO	luisgabriel	luisgabriel		$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	384a9efb-4181-4949-b5e7-ada7d10d85d5	a6753b7f-957b-48be-a434-aa6186881aeb	t	t		\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
ce95df51-b889-4ee2-9737-21652d93c1cc	JOHN LENNON DE SOUZA MAGALHAES	12300	johnlennon		$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	514da07c-6a7f-49cd-a222-b75f0f7cb62a	a6753b7f-957b-48be-a434-aa6186881aeb	t	t	COORDENADOR ADMINISTRATIVO	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
fb735ad6-9795-498a-82b9-7d31d5da13d8	Cristian Almeirda	9910	cristian	cristian@santacasadepelotas.com.br	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	384a9efb-4181-4949-b5e7-ada7d10d85d5	8ffbf951-0c8b-4299-aba8-04c5ec226db5	t	t	Analista de Redes	\N	\N	2026-10-26 08:31:24.565809-03	2026-11-24 14:01:44.960757-03	t
142a496e-71ea-46f4-9a0f-146622392767	ALESSANDRA DOUMID B. PRETTO	alessandrap	alessandrap	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
da95d30c-08df-4d5f-b601-fbfcfd690e2f	ALESSANDRA DUARTE COSTA	alessandracosta	alessandracosta	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
cf05cbdf-1ad2-42eb-8b35-61b4ea50cbb6	ALESSANDRA LIMA LUIZ	alessandraluiz	alessandraluiz	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
cdcded95-2dcf-4d0f-878a-6a705329fd90	ALESSANDRA LOPES DAS NEVES	alessandral	alessandral	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
9736e67e-a21c-4c3b-8715-e669288678bb	ALESSANDRA MARQUES SCHIAVON	alessandrama	alessandrama	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
9b1790c2-02c1-4d5f-af1d-bf3f02af5125	ALESSANDRA NOTARI	alessandran	alessandran	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
aa58d641-36e9-4d5a-967a-200a76f54e82	ALEX MOTA	alexmota	alexmota	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
df850ff1-e0a2-41ec-975b-ce62bb31083e	ALEX MOTA MACHADO	alexmachado	alexmachado	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
5ae32941-6277-4399-97f1-591f10ad6746	ALEX SANDRO BARTZ RIBEIRO	alexbartz	alexbartz	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
eb171942-ccb3-4ed5-a0e2-dc8f8c9e2114	ALEX SANDRO DA MOTA DOS SANTOS	alexsantos	alexsantos	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
8af628f0-95ab-4237-967b-242e13e9964f	ALEX SANDRO FURTADO RODRIGUES	alexrodrigues	alexrodrigues	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
2c65c9f5-5909-4f94-beec-d0a856fc8e53	ALEXANDER GONCALVES SACCO	alexander	alexander	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
3960bb05-a24d-4ad1-a083-e2c81d371cba	ALEXANDRE BAUER HOLZ	alexandreholz	alexandreholz	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
526120f8-eb7a-4670-97de-d413bca39cba	ALEXANDRE DE ABREU GASTAUD	alexandreag	alexandreag	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
7f225d26-62f9-4d88-aa75-c63f01870809	ALEXANDRE FERRAZ FONSECA	alexandref	alexandref	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
1c51d808-34e9-4d7c-b4ae-8592ebf938ba	ALEXANDRE MACHADO ECHEVERRY	alexendreecheve	alexendreecheve	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
695b32d3-5fe3-46a5-b825-a5d514c71d64	ALEXANDRE MESSIAS MENDES FILHO	alexandrefilho	alexandrefilho	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
0079b8d6-92c6-4f92-85ff-1f424d8f2f23	SAMUEL OLIVEIRA DA SILVEIRA	samuels	samuels		$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	514da07c-6a7f-49cd-a222-b75f0f7cb62a	a6753b7f-957b-48be-a434-aa6186881aeb	t	t		\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:15:45.682586-03	t
eb7a6fc2-2960-41dd-a812-4f4d7cf7e446	ALEXANDRE TEIXEIRA MORAES	alexandrem	alexandrem	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b3d20243-9a60-4ee2-93d6-b02aec163de4	ALEXIA VALENTE G. SCHUCH	alexiaschuch	alexiaschuch	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b08fe15e-134d-4e80-82bc-2f1f0f668347	ALEXSANDRA TEIXEIRA	alexsandra	alexsandra	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
70e287ed-87eb-4517-a82d-a14ce5dd5854	ALICE IAHNKE IGANCI	aliceiganci	aliceiganci	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
9dd18d15-4d4b-4062-9c2b-9497357b0da8	ALICE MARQUETTO ABRANTES	aliceabrantes	aliceabrantes	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
2c62df86-6a6c-4494-8e27-6683d1ee6b9a	ALICE RIBEIRO PINTO	alicepinto	alicepinto	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
3cd06c8c-e971-4626-bb79-83698153e293	ALICE WEBER MARQUES	alicemarques	alicemarques	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
7cab41bf-be2c-4bef-94f0-a1c97a995107	ALINA OLIVEIRA	alina	alina	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
e1d0b0b9-6c3b-4a1d-b723-24d27ecf2934	ALINE  SILVEIRA PIZARRO	alinepizarro	alinepizarro	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
823baa82-b965-46a7-854b-15e50ffed6d0	ALINE BICHET NESS	alineness	alineness	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
5f98d454-8fea-4b32-9cf3-8662dc14cf8e	ALINE DOS SANTOS MEDEIROS	alinemedeiros	alinemedeiros	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
7529b865-a94d-44e0-bacd-e7ea45c30081	ALINE JACQUES LEMOS	alinelemos	alinelemos	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
39c9c23a-9afd-4ad4-8768-4c0e5511d313	ALINE MOTTA FONSECA	alinemotta	alinemotta	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
3bed50a5-ab6a-4caf-85d5-2b5d8e670e0d	ALINE SCHERER	alinescherer	alinescherer	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
ca5a2964-a5de-4222-82e9-d985fd51c694	ALINE VIEIRA PINHEIRO	alinepinheiro	alinepinheiro	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
db8423f3-373e-444b-81b2-96e5ce5c4caf	ALISSON LEANDRO GLITZ	alissonglitz	alissonglitz	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
83d8598b-d86d-4b23-892d-9848e2f887fd	ALISSON MARQUES SCHIAWON	alissonschiawon	alissonschiawon	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
ba7c2782-a4d1-404f-a464-93d0544e2b06	ALVARO GARCIA LOUZADA	alvarolouzada	alvarolouzada	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
55dc12f8-fcef-4ff6-9744-781796ae428c	AMANDA ACOSTA MENDEL	amandamendel	amandamendel	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
0036e9a2-4116-491d-9ffd-453973a5523b	AMANDA BORBA R. DA CUNHA	amandacunha	amandacunha	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
4f9b0c55-2eb9-4a8c-a32f-cf1bd91d460e	AMANDA DA FONSECA MADRUGA	amandamadruga	amandamadruga	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
065314a2-1102-4058-b7b6-10f2fba40f0c	AMANDA DE PAULA LEMOS	amandalemos	amandalemos	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
9ed01e6a-02b4-4e7e-8ec7-760e6dda5f85	AMANDA DIAS RIBEIRO	amandaribeiro	amandaribeiro	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
009fc083-1199-4f89-89b6-c2b8e9e0ada0	AMANDA DOMINGUES UGOSKI	amandaugoski	amandaugoski	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
50bb710a-8589-4d78-9222-26607746fd20	AMANDA HALFEN LEAL	amandaleal	amandaleal	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
353a0944-ca8b-4bdd-a153-f8e2cde60802	AMANDA LEAL MOREIRA	amandamoreira	amandamoreira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
0306d195-a89f-4392-86db-86166624ec01	AMANDA RIBEIRO HERTZBERG	amandahertzberg	amandahertzberg	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
50791fd6-391f-46ed-8b6b-fe7bc46cd05f	AMANDA SICA TORTELLI	amandatortelli	amandatortelli	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
503707cd-1c68-44c3-beb5-34e0a776ed53	AMANDA XAVIER GERALDO	amandageraldo	amandageraldo	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
a4d13617-3977-4cd5-8729-aca8b5dacd35	ANA CAROLINA AZEREDO TESSARO	anatessaro	anatessaro	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
75711db4-3382-43a6-8176-d12c5e448890	ANA CAROLINA FERREIRA STOCHERO	anastochero	anastochero	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
fb1b2a03-484c-4b36-99f6-5f22b425c650	ANA CAROLINA JORDÃO CUIMBRA	carolinajordao	carolinajordao	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
bb0d938d-c1e7-4026-a303-9a959e8f367f	ANA CAROLINE DA S. VARGAS	anacaroline	anacaroline	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
4e23bbf8-2a9b-428e-8dd1-9feafc15fc04	ANA CECILIA ROSA DE PAULA	anacecilia	anacecilia	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
f78be6d2-1c8e-41f3-97e6-4842733af814	ANA CLARA LACERDA DA SILVA	anasilva	anasilva	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
5313524f-b1bc-4a4f-b541-279df22db7e2	ANA CLAUDIA GARCIA DA SILVA	anagarcia	anagarcia	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
6dc67fcd-760b-4ad0-9ff7-b2e774a5ac6b	ANA CRISTINA AMARAL PEREIRA	anapereira	anapereira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
d6a2b841-d874-4142-ada8-c7437eee8d34	ANA ELIZABETH SANGUINETE RODRI	anarodrigues	anarodrigues	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b635fc37-244f-48d8-a8d0-71c25643d4d3	ANA LUISA HULGUIM VARGAS	anavargas	anavargas	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
0811007d-3cbb-422f-8440-7ce655f08c34	ANA LUISA POLETTO	anapoletto	anapoletto	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
fb054225-49d3-441a-8f16-5df96d70e1ac	ANA LUIZA BEHRESDORF REIS	anareis	anareis	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
8994cc07-94f0-4f2b-b7a6-63bbb231ff79	ANA LUIZA MACHADO VASCONCELLOS	analuiza	analuiza	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
34d10b06-dfa5-413d-b4fe-0faec61db87b	ANA MARIA VILELA DE ALMEIDA	anavilela	anavilela	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
213e9965-3749-4c9b-9cd8-88da8393c6e5	ANA PAULA BUENO COUTINHO	anacoutinho	anacoutinho	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
93a01bdc-653d-47cd-abc1-e67bafea6680	ANA PAULA FERREIRA DE MELLO	anapaulamello	anapaulamello	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
cf0c79ae-df13-434e-bf61-b76e21c109b5	ANA PAULA GONCALVES MUNIZ	anamuniz	anamuniz	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
1f765ba9-3b78-4bbd-80c1-bf3934ba0c7b	ANA PAULA GRAFF VERNETTI	anavernetti	anavernetti	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
80aeda77-71a7-4a35-8a4f-2f1f34c5eb21	ANA PAULA POLETO	anapoleto	anapoleto	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
0022ec65-3e49-401c-9b94-d80c160de739	ANA REGINA BARCELOS CUNHA	anacunha	anacunha	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
49a7900f-487a-44fd-b989-c54269ac6c85	ANALICE JAMBEIRO (ESTAGIARIA)	analicej	analicej	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
2c6dff69-937b-4919-b4ee-ca909d299764	ANDERSON DA FROTA LISBOA	andersonlisboa	andersonlisboa	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
27d624eb-6ab8-428f-9060-943623783146	ANDRE	andre	andre	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
76f97cf8-dfc0-49ab-a14a-15123d0e8dc3	ANDRE BAUER SICA DINIZ	andrediniz	andrediniz	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
836dd10c-7615-484c-8aa4-b2a075de3da0	ANDRE CASES DA LUZ FILHO	andrefilho	andrefilho	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
8beaf633-7630-45ce-bd97-7cfef600cd3c	ANDRE LUIS DA SILVA ARANHA	andrearanha	andrearanha	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
7d8b1fa9-d032-4df1-9568-8dedc7c70940	ANDRE MICHAEL DE SOUZA	andresouza	andresouza	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
bb8e241f-4670-46cf-ba5d-c31dab24eac2	ANDREA DE QUADROS BERTONI	andreabertoni	andreabertoni	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
43bdbcf1-4303-4b18-a2d9-8b16846965a6	ANDREA VIEIRA DOS SANTOS	andreasantos	andreasantos	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
0ac5ca24-740e-48e2-b2cf-84f889863ae9	ANDREALIZE RODRIGUES DA SILVA	andrealizesilva	andrealizesilva	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
27fcf8db-b315-4209-8860-325d72850590	ANDREI BARBOSA OLIVEIRA	andreioliveira	andreioliveira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
0498d92e-c1e4-4231-9735-dfed564f1313	ANDREI DA CRUZ BLANK	andrei	andrei	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
2e91e584-9ce3-448c-bf36-3f9090096d79	ANDREIA CARDOSO RODRIGUES	andreiarodrigue	andreiarodrigue	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
c69d69f4-003e-45bc-a07c-4511db72411b	ANDREIA DAIANE SANCHES CORREA	andreiacorrea	andreiacorrea	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
43132baf-0c95-4e06-9945-56c2582b041a	ANDREIA GOBEL TAVARES	andreiatavares	andreiatavares	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
a5f44571-690e-4907-b98a-1369ff04fc2a	ANDREIA SIMONE T. DE FREITAS	andreiafreitas	andreiafreitas	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
c1286098-e3d3-4c46-b914-4fb3781af74e	ANDREIA VILLELA FOUCHY	andreiafouchy	andreiafouchy	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
3d9c985b-1028-42ae-9461-9b20b79d9562	ANDREINA ARAUJO DE OLIVEIRA	andreina	andreina	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
2988ee20-bee1-4bd3-92f9-f46dc555d764	ANDRESA BARBOSA	andresab	andresab	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
507a551f-0386-45f0-873a-d455625db7b3	ANDRESSA ALDRIGHI KROLOW	andressakrolow	andressakrolow	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
556571f2-a266-46da-a0bf-f2630b315a8d	ANDRESSA DA ROSA BORGES	andressaborges	andressaborges	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
edf6bf09-ebca-4116-bd9b-c250d4f251f2	ANDRESSA DA SILVA HENRIQUE	andressahe	andressahe	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
98769b29-1b27-48a9-9476-58c13665ba59	ANDRESSA DAMASCENO	andressad	andressad	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
81a82537-18c4-48ad-8c8e-ea6de5fefb51	ANDRESSA DE OLIVEIRA BLANKE HE	andressah	andressah	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
556d1ccd-b9f7-4d40-9986-5b76d22556a8	ANDRESSA GOICOCHEA	andressag	andressag	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
3642e16d-5388-404f-9d0b-b063aba5031c	ANDRESSA LACERDA SILVA	andressasilva	andressasilva	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
90964177-a382-4049-af87-dcfbf614d822	ANDRESSA OLIVEIRA DA SILVA	andressaoliveir	andressaoliveir	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
e2299cd6-3157-4f26-aae3-7dba606fb921	ANDRESSA PAOLA NOVELLO CARPENA	andressacarpena	andressacarpena	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
6873f497-0499-42df-90f1-12a20f5386d8	ANDRESSA PEREIRA DIAS LUCAS	andressalucas	andressalucas	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b0bd1b0d-5a84-42e4-8bd8-0931e67080cc	ANDRESSA XAVIER MADRUGA	andressamadruga	andressamadruga	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
fd3e0692-b15a-4992-84dd-c711cff9b8cd	ANDREY AVENCURT HENRIQUE	andreyhenrique	andreyhenrique	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
6ec54ca3-47d7-4685-9b2d-1ba0dcd4adf6	ANDREZA ERDMANN FURTADO	andrezaf	andrezaf	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
2c15d6c2-9c46-475e-b7f4-1e62de8bd53c	ANDREZA FERSULA VASQUES	andrezavasques	andrezavasques	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
76b73cfb-f52b-474f-9ff1-c138388d5895	ANDREZA GUTERRES DUARTE	andrezaduarte	andrezaduarte	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
c636fb2f-d332-425b-9129-ac24c02e8340	ANDRIELE LIMA DA ROSA	andrielelima	andrielelima	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
80f5366f-3d62-42c2-a962-41ba09f99411	ANDRIELE VAZ DIAS	andrieledias	andrieledias	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
60a0a6f9-0d8b-4547-a737-5f170e963f00	ANELISE	anelise	anelise	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
5dc660b1-8f5c-4de6-b0a2-6a357e80ecd3	ANELISE BORGES	aneliseborges	aneliseborges	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
d4f6a10a-eefe-476f-acc9-db59340e1e22	ANGEL CAROLINE ROCHA	angelrocha	angelrocha	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
716ee960-66fb-468f-b4ef-a4bc4de87604	ANGELA AGUIAR DE MENDONCA	angelamendonca	angelamendonca	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
263948a8-da34-470e-9ca9-b68a0454e3b8	ANGELA MARIA FERREIRA JORGE	angelajorge	angelajorge	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
4bfb08f6-0d06-46c6-bb02-740572ac77ac	ANGELICA BANDEIRA A. MOUTINHO	angelicab	angelicab	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
f3dd5075-bc6d-45ae-bb2d-f9624e88cae3	ANGELICA DA ROCHA CUNHA	angelicacunha	angelicacunha	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
e3025f04-e0f8-4969-94d0-bb3151f65264	ANGELICA LAMEIRAO	angelicam	angelicam	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
3d3e0b48-156c-4a8d-a0e8-d486252981b4	ANGELICA NEUMANN BALZ	angelicabalz	angelicabalz	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
2503f15d-63b8-4172-b152-c6a09bb61ef5	ANGELICA OSTEMBERG AFONSO	angelicaafonso	angelicaafonso	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
3644dec3-44f0-4ca8-9a66-da0d0bd92115	ANGELITA D.SANTOS DE OLIVEIRA	angelitasantos	angelitasantos	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
22b1f11a-e404-46f9-9af3-88369bdc68d2	ANGELO	angelo	angelo	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
c8eda9b7-5b5b-4f82-8854-a0f868dc446d	ANGELO MOURA ABREU	angeloabreu	angeloabreu	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
08151531-a93b-4253-a9ad-b30b279d6495	ANICE WOLSCHIK SCHELEGE	anice	anice	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
2065f602-e92d-4c0e-b29c-4329ecc32349	ANTONIELA CANEZ ESTEVES	antonielaesteve	antonielaesteve	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b8b1ed71-bff0-492f-b981-610b7dc6a05d	ANTONIO	antonio	antonio	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
7d79dbfa-0706-4d2f-9905-ec009f7da4c5	ANTONIO BOESCHE ALEIXO	antoniob	antoniob	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
6bea4769-0bc0-4138-b087-dc7496d6d967	ANTONIO CARLOS S. DALBON FILHO	dalbon	dalbon	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
3a0a2298-dbb8-4545-979a-d250b6c17799	ANTONIO CESAR GONCALVES BORGES	cesarborges	cesarborges	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
6c51edcb-b570-4cf1-809a-870a0958880d	ARETUSA ARADIA FRANCESCHET	aretusa	aretusa	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
ce84b588-336f-4196-8fda-69bfaba10d08	ARETUSA DA SILVA T. DE BORBA	aretusaborba	aretusaborba	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
fbe52874-9aec-45a0-a822-e2f43be469f6	ARIADNE LEAL BARBOSA	ariadnebarbosa	ariadnebarbosa	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
3b7e2d97-bc02-48a4-9a7e-06f9706afff0	ARIANE ECHEVENGUA CARDOSO	arianecardoso	arianecardoso	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
fa94c8a2-35ba-4c5b-886b-7e7097ef0e3d	ARIANE MUNHOZ BORGES	arianes	arianes	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
2489a7f7-856c-4c5b-b941-eeacb3b05b3e	ARIANE SILVEIRA DA ROSA	arianerosa	arianerosa	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
220659b1-1bf1-43f6-b529-f7b0bbb84e3c	ARIEL DA ROSA ONEGA	arielonega	arielonega	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
34cb6edb-86e9-404d-a8c7-7aa697f9a013	ARLETE ALDRIGHI	arletealdrighi	arletealdrighi	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
f4b15ead-6b29-4fb3-808f-b4105d2915b7	ARLETE ESPIRITO SANTO F. KNUTH	arleteknuth	arleteknuth	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
ece59c43-692a-49f6-94fe-81d5b2ff14a8	ARTHUR CALEIRO (JV)	arthurc	arthurc	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
7bb73916-3f34-40ef-a08a-54e647687b31	ARTHUR FERREIRA CALEIRO (JP)	arhturc	arhturc	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b7128185-39c3-4650-95fa-c3f803617075	ARTHUR MULLER DA SILVA	arthursilva	arthursilva	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
0d632752-c100-452a-8814-e739b3907b7c	ARTURO VETROMILLA CARVALHO	arturov	arturov	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
c31bef37-ad24-4f3c-b825-de1ec8de6e4a	ARUA BRIGNOL CAZANE	aruacazane	aruacazane	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
8ff5c3a5-dada-453e-bb4b-03c76b6e17f7	AUDITORIA	auditoria	auditoria	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
3cb5d145-f33a-4260-b76c-72ef8f5aedb5	AUDITORIA SECRETARIA SAUDE	auditoriasms	auditoriasms	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
1f3e6880-8f40-4a74-9686-006ab1ca8624	AUGUSTO HOMEM CARVALHO MANSUR	augustomansur	augustomansur	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
8a828afd-7abb-49b3-8b6a-b4063078b1ac	AUGUSTO RODRIGUES VASCONCELOS	augustov	augustov	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
792b9708-7556-48cf-8f48-47f859056592	AUGUSTO ZIMMER AMARAL DA SILVA	augustoz	augustoz	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
96d405b9-9b15-4bb6-8f78-f7de228f5f24	BARBARA CARNIATO	barbarac	barbarac	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
65cb2742-5b67-4b2a-bfde-382ab3265e94	BARBARA JULIANE NUNES SCOTO	barbarascoto	barbarascoto	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
1e9491ee-d04f-4f53-a73e-784fcf27f309	BARBARA MACIEL MOTA	barbaramota	barbaramota	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
9e8235fc-d2dd-441c-93a4-8a24820b5104	BARBARA TOMASI SASSI	bsassi	bsassi	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
c15bde1a-ab62-41ed-bb27-3cc324b73192	BEATRIZ BRITO DA SILVA	beatrizsilva	beatrizsilva	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
f56cf22c-73f7-4062-bb87-f5c00d8021c9	BERENICE MARQUES IBALDO	bereniceibaldo	bereniceibaldo	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
3a5b9275-ee8b-451d-884f-5bc33afc6eca	BERNARDO VAZ PERES ALVES	bernardovp	bernardovp	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
f6f6ea78-dad9-4038-874f-51985d9a62cc	BETHANIA SOUZA VAN DER LAAN	bethania	bethania	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
73b9e8e6-b9fc-4f8f-9dd4-07adbdad227c	BETINA DE ALMEIDA ARTUS	betinaa	betinaa	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
05d814a7-b2a8-4d61-a29d-67b1ff9affbe	BIANCA CAMPOS FERREIRA	biancaferreira	biancaferreira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
fcec0d28-e99d-41f7-be75-cf6756c9081e	BIANCA MELLO ENNES	bianca	bianca	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
4d782e80-a57d-4c43-a0a5-a542359d76c6	BIANCA RODRIGUES SZCZESNY	biancaszczesny	biancaszczesny	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
2260c06c-cfbf-4875-96d5-7228bbd5ddc7	BIBIANA BAUER BARCELLOS	bibianabb	bibianabb	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
90f16dbf-badb-43f5-946c-c5b782acb09f	BLOCO-PN	bloco	bloco	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
86f445f6-cbe0-43fb-92db-dc9c710e56b7	BRENDA CORTEZ BIERHALS	brendabierhals	brendabierhals	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
6f5199a8-cbc6-4eac-920d-f3d4daee2efc	BRENDA DE OLIVEIRA SANCHES(JV)	brendasanches	brendasanches	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
d229f58e-5139-419f-b3d1-ddad49f9b2eb	BRUNA CABISTANY BARBOSA	brunabarbosa	brunabarbosa	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
6785ae65-8ea5-4e65-aa86-e86f89aa9bd3	BRUNA CONTREIRA CHAGAS	brunachagas	brunachagas	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
0f8de6b3-6437-4bf1-b562-dbf2bab77f88	BRUNA CORREA LUTZ	brunalutz	brunalutz	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
05a58d89-e88b-4f19-9ba3-9afd93eeca28	BRUNA F. RIBEIRO DA SILVA	brunaf	brunaf	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
321e3c1b-882e-4b3a-9aa2-40cccba122c0	BRUNA GABRIELE EICHHOLZ VIEIRA	brunav	brunav	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
29191faa-0bb5-4bbd-a928-cdb2a0f977a2	BRUNA GAZONI DE SOUZA	brunasouza	brunasouza	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
1dd14bce-72be-4d83-adf6-a4f874cd2981	BRUNA GOMES MAFRA	brunamafra	brunamafra	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
223405d1-e188-4883-a1c0-4394905564db	BRUNA GOMES SOUZA	brunagsouza	brunagsouza	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
1cbe8e0f-10e8-47aa-aac9-51ec54b25780	BRUNA GONÇALVES P.ROCHA MENDES	brunamendes	brunamendes	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
4f525892-3c51-42d7-975e-b37d3704c1cb	BRUNA HELENA PEREIRA	brunapereira	brunapereira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b7f4980a-432d-4a28-8afc-50fce0a91239	BRUNA LILGE CARDOSO	brunacardoso	brunacardoso	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
8ba9ba54-b1e2-4e0c-bbfa-12ccb3b4c48b	BRUNA PINTO DUARTE	brunaduarte	brunaduarte	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
68f3e4ae-d91b-4bae-9433-86e0c8e5c36f	BRUNA RAMOS VIEIRA	brunavieira	brunavieira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
744d013e-27c4-4652-95d0-9aae5afe1d50	BRUNA RODRIGUES DOS REIS	brunareis	brunareis	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
0b427c4a-ce85-45a9-878e-e0bc0551924e	BRUNA SOUZA PEREIRA	brunap	brunap	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b6e2f81d-3a6c-4be8-ae15-2f9d9c065c4f	BRUNA TERRES TAJES	brunatajes	brunatajes	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
5e33f44e-557d-4070-88b9-789adb45d7ea	BRUNO A. MADRID FRANCISCO	brunomadrid	brunomadrid	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
932f2352-761c-4ed0-9500-3f31bce1ab7d	BRUNO ARAGAO SOARES	brunosoares	brunosoares	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b9757468-5447-4d2d-bf1f-d1ceb4122eed	BRUNO BARROS SCHIMITHES	brunoschimithes	brunoschimithes	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
f37e2cfb-812c-4a02-89c9-0371650cb24e	BRUNO DE MORAES GOMES	brunog	brunog	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
37bbc0fd-2fea-46ad-9cc7-1a7285ad7bb8	BRUNO DOS SANTOS TEIXEIRA	brunosantos	brunosantos	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b49e227a-513b-48bc-9b65-38d8ac3a88e0	BRUNO LOPES KOECH	brunok	brunok	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
67fb6265-1552-4fe2-b685-52f290ce5ac9	BRUNO PASSOS LAPISCHIES	brunopassos	brunopassos	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
af9d2cad-817d-4446-b52a-f2eefd2ad51b	BRUNO PEREIRA CONCEICAO	brunopereira	brunopereira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
3d7dba99-80ca-47ae-b1d5-b3acfb6c0dd5	BRUNO VASCONCELOS (JOVEM)	brunogabriel	brunogabriel	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
5a87664d-fda6-4fc4-ab7c-114073e4af49	BYANKA LIMA VIEIRA	byanka	byanka	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
3387417f-2d25-4b10-93f1-6d69c427abf7	CALEU OLIVEIRA DIAS	caleud	caleud	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
95d16119-bd42-4626-b19b-8a9d7fdd04c1	CALIOPE GOMES DA SILVA	caliopesilva	caliopesilva	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
ea54d987-f2a2-4dc4-a1a5-a2fcb5cbdf1e	CAMILA	camilarh	camilarh	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
d8d819aa-c44c-4a21-9dad-e536ab6dfba5	CAMILA CAMARGO	camilac	camilac	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
f768a8fd-0fac-4925-a295-8bd5dd1ec9e0	CAMILA CASTRO	camilacastro	camilacastro	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
2bd1ae9d-06aa-457d-bc71-549fee383eea	CAMILA DIANA CARDOZO DE LIMA	camilalima	camilalima	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
d27c97be-4b0d-498a-b4a8-64f6ef054923	CAMILA DO AMARAL ZORZOLLI	camilazorzolli	camilazorzolli	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
e185d907-6244-43e9-966c-ae6d280970a8	CAMILA FERREIRA BUSS	camilabuss	camilabuss	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
007771a6-d498-4b64-83d9-1d7ca45433a4	CAMILA FONTANA	camilafontana	camilafontana	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
9493d2bb-e652-455f-9629-ac8df6f3262a	CAMILA HELENA MEDEIROS COSTA	camilacosta	camilacosta	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
e0f3b0dd-cc75-4321-9fef-98eea2e515a2	CAMILA O.DA COSTA BALDISSERA	camilab	camilab	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
045d6736-92ad-44bf-bea5-a528249570c4	CAMILA RIBEIRO ELIAS	camilaelias	camilaelias	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
20c2c4e7-ff27-42e1-9ccc-a1bb9d5ff386	CAMILA ROTTA PEREIRA	camilarotta	camilarotta	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
f2318480-9357-4402-b56d-dfa003ef9464	CAMILA VANESSA LOPES HEMERLY	camilahemerly	camilahemerly	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
3c7bb605-5c30-4cd9-9983-9551afbc4c9c	CAMILA VIEIRA DE MORAES	camilafarias	camilafarias	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
c208900a-d90d-47b5-8788-a150c7da8837	CAMILLA BARBOSA VIEGAS	camillaviegas	camillaviegas	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
62f7bf93-6e95-4fcc-a1dd-e2d44e2a7a42	CAMILLA DOLINSKY MACCHI	camillamacchi	camillamacchi	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
8c490fd9-0ddc-405b-8046-46642048194f	CARINA DOS SANTOS DA FONSECA	carinafonseca	carinafonseca	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
529a389a-f9d1-49bc-b746-494d42a40b01	CARLA ANSELMO NEVES	carlaneves	carlaneves	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
af25551b-cd2e-4275-a52d-e997a913aa59	CARLA MARTINS PALACIO	carlapalacio	carlapalacio	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
63c0c268-db8e-4de7-a356-320762152f10	CARLA NUNES CARDOSO	carlacardoso	carlacardoso	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
32c7c0ef-f8e0-410f-a0da-80c06bc644d3	CARLA P. GONCALVES FERREIRA	carlaferreira	carlaferreira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
1814e9f0-60e7-4673-997c-de7a5cc0dea6	CARLA REGINA GONCALVES FONTES	carlafontes	carlafontes	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
1a060a3c-f769-44d2-9476-2618d8776ec7	CARLA REJANE BERDET COITINHO	carlac	carlac	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
56a00ed0-d4db-4276-a2e0-d841d242170f	CARLOS SCHLEE GOMES	schlee	schlee	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
5dbf2be1-c34f-4b61-a7cc-1e76778ec4b4	CARMEM ROSANGELA F. PEREIRA	carmempereira	carmempereira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
3f2177c7-5bf3-4421-9dac-721ac704dee0	CARMEN BEATRIZ SANCHES SOUZA	carmen	carmen	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
3250dcad-2d2c-41e4-ad73-b694a6663c3b	CARMEN GENI MACHADO DA LUZ	carmengeni	carmengeni	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
d8f6d4cd-06eb-409a-bb55-9e0822dc15a1	CARMEN LUCIA MEGIATO DA CUNHA	carmencunha	carmencunha	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
1b454d8f-263f-40d1-b66c-e0ce65cc3dba	CAROLINA AVILA VIANNA	carolinavianna	carolinavianna	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
ca0a775f-7817-4990-b081-44d40268b33b	CAROLINA FERREIRA BARCELLOS	carolinabarcell	carolinabarcell	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
f0651036-39ef-4956-9a57-ea34e27f5eff	CAROLINA FERREIRA VERGARA	carolinavergara	carolinavergara	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
a7e14582-cdb3-4239-8f56-a0be9dad01b4	CAROLINA KMENTT COSTA	carolinacosta	carolinacosta	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
a49f3c84-d215-4ab5-8c7d-224cb9d99221	CAROLINA LIMA DE FREITAS (JP)	carolinafreitas	carolinafreitas	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
3dab25c4-ca08-4463-9213-58846a7bb467	CAROLINA MOREIRA MAULAZ	carolinam	carolinam	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
6e71ba2d-0079-402e-9111-93b5790dbc34	CAROLINA NUNES LEIVAS	carolinaleivas	carolinaleivas	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
9ebb897e-d8cf-4a8a-9d1c-2640c860d5c9	CAROLINA PESSI BUCHWEITZ	carolinapessi	carolinapessi	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
62cf4ed3-4223-4f4e-84bd-94ae4392e55f	CAROLINE BRUM BOHMER COELHO	carolinecoelho	carolinecoelho	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
e217abbb-671c-431e-9977-f318ac779199	CAROLINE CAMPELO SOARES	carolinesoares	carolinesoares	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
a4296964-fc2a-43bb-90af-af238798977d	CAROLINE CAVALHEIRO PACHECO	carolinepacheco	carolinepacheco	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
bf52f3c3-86b1-4cd9-9712-c8f5c8b612ed	CAROLINE DE O. VARGAS LEMKE	carolinelemke	carolinelemke	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
152604a4-1161-4a44-b7a2-a982c11fe9dc	CAROLINE GENIZI VITORIA PEREIR	carolinegenizi	carolinegenizi	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
397a6462-f48b-4c93-9fa9-903597fc0101	CAROLINE GOUALRT QUEVEDO	carolineg	carolineg	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
f36fc842-d467-4eb7-bf8f-9929c094fabc	CAROLINE HOFFMANN	carolhoffmann	carolhoffmann	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
c888494d-2a25-4bf7-9a77-fc464f6dc592	CAROLINE MATSUI FREITAS	carolinefreitas	carolinefreitas	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
ecd67391-cb5d-44b2-90a9-668dcfad82ea	CAROLINE RAMOS ROSADO	carolinerosado	carolinerosado	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
464fe666-0a08-4c8c-b137-371fd451abf0	CAROLINE SOUZA MATTEI	carolinemattei	carolinemattei	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
5fdebaee-155e-4bff-be66-80661e22c710	CAROLINE VICTORIA V. DA SILVA	carolinesilva	carolinesilva	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
6b31ae01-5bae-4fc4-9d92-5d7b2945064d	CASSIA RODRIGUES FAGUNDES	cassiafagundes	cassiafagundes	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
46ebcaa3-5164-4c9f-a1f5-2d63ee5e65fa	CASSIA RODRIGUES RIBEIRO	cassiaribeiro	cassiaribeiro	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b96fb3ca-b43b-4df2-9b05-536128614e0d	CASSIA SIMONI ALVES PASSOS	cassiapassos	cassiapassos	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
9161da22-f580-49fa-be30-0528fc8b8dd8	CASSIO MELLO TEIXEIRA	cassiot	cassiot	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
83a0e87c-9b67-4726-bc1b-517f9e9c1a18	CATIA BEATRIZ PEREIRA DA ROSA	catia	catia	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
2c1e5537-6711-43fe-b008-f692ba84425a	CATIA DA SILVA BARCELLOS	catiabarcellos	catiabarcellos	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
476f089a-5bcc-4c4e-9928-62aded51dcb5	CATIA DELCINA DA SILVA SPECHT	catias	catias	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
4c82288d-eae5-49f6-85f6-70b76fb12e7e	CATIA GIOVANE VERGARA MAIA	catiamaia	catiamaia	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
0bc175b0-9c74-424c-9d41-e476869ae63d	CATIA REGINA SCHWANTZ LONGO	catialongo	catialongo	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
861ab793-f99b-42d7-a42b-5596b0387e4f	CAUANA RODRIGUES TAGES	cauanatages	cauanatages	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
ce12111b-5159-4672-ba47-0c945e2dd3a3	CESAR DA SILVA FERREIRA	cesarferreira	cesarferreira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
a94c7cb2-e7e6-4fde-8e49-1ad6cc30e72f	CHAIANE RADMANN CARDOSO	chaianecardoso	chaianecardoso	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
07b18f20-aaad-48e6-b7c8-cbfb46d3f6a5	CHARLINI LIMOES MENARE JORGE	charlini	charlini	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
d2d6ad95-3340-44ce-ac32-1b779ebb6f1c	CHARLLES DAVID G. GONÇALVES	charllesg	charllesg	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
23508873-b1bc-4cfd-b187-1da5afaf974f	CHIARA PADILHA COSTA	chiarac	chiarac	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
ec0b0e40-fdd9-490f-809e-0f129b9463b3	CHRISTIEN DANNEMBERG DA CUNHA	christien	christien	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
91853bb9-c74f-473f-a396-d260f53eb72e	CIBELE ALMEIDA NUNES	cibelenunes	cibelenunes	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
1a4af3d6-c0e3-4aab-8019-7a342bc671cd	CIBELE CRUZ REZENDE	cibelerezende	cibelerezende	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
efbe61b7-63cb-427c-801d-bea10e8fcea6	CILENE VEIGA FERREIRA	cileneferreira	cileneferreira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
0f3dfceb-d583-43de-a651-1439e2bc127c	CINDY CRUZ MACHADO	cindymachado	cindymachado	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b3f6c47c-bdb6-4c2e-bf57-4b782b1eb9e8	CINTIA DUARTE ORNELLAS	cintiaornellas	cintiaornellas	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
d2411486-1d2d-4589-9906-f34cbe2695ea	CINTIA GARCIA DAS NEVES	cintianeves	cintianeves	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
5e675668-cf37-4649-aeec-37462b1e7fdc	CINTIA LOPES DOS SANTOS	cintialopes	cintialopes	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
9b31c7e9-73a1-4002-afc4-6bd652a0bbdd	CINTIA MARIA ROSARIO	cintiarosario	cintiarosario	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
1f2adf1a-6393-4f98-a11d-28ee491e804c	CINTIA OLIVEIRA RITA BESKOW	cintiabeskow	cintiabeskow	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
24484eeb-011e-426f-a03b-a39e148b808c	CINTIA RIBEIRO CARDOSO	cintiacardoso	cintiacardoso	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
107116ad-db3d-467e-a6ca-8831c7bee7bf	CINTIA TORMA DA SILVA	cintiatorma	cintiatorma	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
9a0a0828-9c5d-4df5-957f-e9313a4e9e19	CLARISSA LISBOA ARLA DA ROCHA	clarissar	clarissar	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
e88a3d3e-7028-43b1-9b84-e42274ac52ca	CLAUDETE R. DE MELO FUENTES	claudetefuentes	claudetefuentes	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
7e21bed7-ec3d-4206-8313-3aba86f72448	CLAUDIA J.M LOPES DA SILVA	claudiasilva	claudiasilva	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
331156f0-6f9c-4ffb-aab2-19f56adb16b7	CLAUDIA OLIVEIRA MACHADO	claudiamachado	claudiamachado	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
02987600-fff0-46b6-9c10-d5611933e67a	CLAUDIA PATRICIA DA S. FONSECA	claudiafonseca	claudiafonseca	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
45d4ff00-5e85-4886-9305-5c6a8d45637f	CLAUDIA ROSANE PEREIRA SOARES	claudiasoares	claudiasoares	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
f6c833f2-9ddc-46e7-bed8-ac515352a8e9	CLAUDIO AMORIM VIEIRA	claudiov	claudiov	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
65d60131-5cf2-49a2-ba01-ca41e4cfb7c4	CLAUDIO DANIEL NAWWAS D.SANTOS	claudionawwas	claudionawwas	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
44b4f4dd-94bf-4608-8065-7a8aa3efa01a	CLAUDIO STAPASSOLI FILHO	claudio	claudio	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
5df5928c-2d76-49b3-8583-4d499576b68f	CLAUDIR ANTONIO DA S. JUNIOR	claudir	claudir	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
094719ab-a360-4595-8148-f3a87c667d1c	CLEIA BEATRIZ GOMES E SILVA FA	cleia	cleia	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
ecfdc753-4480-45cd-ab2c-526245671170	CLEIDE TELES PETER	cleidepeter	cleidepeter	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
d25cc1a6-4733-4eff-acc6-02a86f5959e4	CLEITON GUTERRES KLEMTZ	cleitonklemtz	cleitonklemtz	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
59ab9ef4-b4bb-4ba1-aa20-6ccf712b2519	CLEITON WILLRICH AFONSO	cleitonafonso	cleitonafonso	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
587a0d0a-a9a1-4b1b-a2c9-80caaeaad731	CLEITON WILLRICH AFONSO	cleitonw	cleitonw	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
ae6f7e61-f1bb-48c2-89fb-4c2d33ff686f	CLENECI LAUTENSCHLAGER	cleneci	cleneci	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
cf278b7b-b700-4249-a111-0e8c5b08ce73	CLENIMAR DA SILVA MATIAS	clenimar	clenimar	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
62af90d7-ee1f-4b35-a04a-931b74ea36b0	CRICIELEN GARCIA FERNANDES	cricielen	cricielen	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
287bb9fd-91e3-40b0-b066-dc2de5922a6b	CRISLAINE KONRATH NUNES	crislainenunes	crislainenunes	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
ace15c4f-a474-4035-b63d-6f37fa331118	CRISTIAN DOS SANTOS FREITAS	cristianfreitas	cristianfreitas	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
1454d219-dc04-4845-8d9c-5fb4b4af21a8	CRISTIANE BEIRSDORF	cristianeb	cristianeb	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
523649d2-d3d1-45ff-be31-d7d685837b9d	CRISTIANE CARVALHO DE OLIVEIRA	cristianeolivei	cristianeolivei	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
950c0258-1f87-4b51-9b87-bf29895b5d32	CRISTIANE CAVALHEIRO FARIAS	cristianef	cristianef	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
33000305-6ba7-4964-bacf-eb7211b6117e	CRISTIANE DA LUZ FARIAS	cristianefarias	cristianefarias	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
e1eceece-47f4-461f-9a74-db8ca4300945	CRISTIANE DANIELE S. MESTRET	cristianed	cristianed	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
1606a82d-8fdf-4fad-9727-e0317303d5c9	CRISTIANO ALVES PEREIRA	cristianoalves	cristianoalves	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
78fc33ca-d129-4057-a983-4e8af44bb570	CRISTIANO DE AQUINO DEMARCO	cristianodemarc	cristianodemarc	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
3570b6dd-4cb4-4bfb-8795-e8baf3b4a01c	CRISTIANO PORCIUNCULA SILVA	cristianosilva	cristianosilva	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
e3c95180-7376-417d-8cdb-c65ea0234ed0	CRISTINA BATISTA GORDO MACHADO	cristinamachado	cristinamachado	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
6599e261-4623-4ecd-b91f-c2d8463d5cec	CRISTINA COELHO BATISTA	cristinabatista	cristinabatista	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
043b0fac-9bc8-453c-9754-0b13be2f0095	CRISTINA GOUVEA DIAS	cristinadias	cristinadias	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
3fb41f16-9104-45fb-b8a1-1ef2f4d25f18	CRISTINA HORN MEDEIROS SALDANA	cristinasaldana	cristinasaldana	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
70ce264a-8a85-4e81-8244-6eea1a727b55	CRISTINA PERES MAURICIO	cristinamaurici	cristinamaurici	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
8835bfba-9d2f-4943-999f-78fe7ff75d57	DAIANA DE BORBA SOARES	daianasoares	daianasoares	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
a1f908b7-7a1c-42f4-a9d1-b04ec7018258	DAIANA OLIVEIRA DOMINGUES	daianadomingues	daianadomingues	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b7f434d0-9305-4f58-a49e-9496e85862ce	DAIANE BARBOSA CASARIN	daianecasarin	daianecasarin	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
2fc54215-9a08-4f9d-9522-6b94ca2a232f	DAIANE DA SILVA DE OLIVEIRA	daianesilva	daianesilva	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
8ed045ac-bd5a-4a53-80a6-20ef16519384	DAIANE DA SILVA GARCIA	daianegarcia	daianegarcia	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
0eb03b18-4446-453d-86fc-cbd58f1b54df	DAIANE DAL COL DAMAZIO	daianed	daianed	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
eb845e6f-a5e5-457d-b88e-a554a5438cae	DAIANE DE AZEVEDO FUHRMANN	daianeazevedo	daianeazevedo	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
c18aa5b0-3a85-4018-8d66-84b53e0bafb4	DAIANE EINHARDT RODRIGUES	daianerodrigues	daianerodrigues	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
689f69bf-e173-4430-916d-abe5e7ceeb66	DAIANE FERREIRA ACOSTA	daianeacosta	daianeacosta	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
44124f24-68bc-4ccb-a664-61286cc4e9d6	DAIANE MARQUES KRUGER	daianekruger	daianekruger	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
d25a949f-109c-4aa5-ab10-493a145d2510	DAIANE MENDES NUNES	daianenunes	daianenunes	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
9eb97fe9-d340-46cc-b9a9-6f7301595df9	DAIANE MONTEIRO MACHADO	daianemachado	daianemachado	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b2b50ffb-8f23-4c18-b38a-744fc9787615	DAIANE MORAES ESLABAO	daianeeslabao	daianeeslabao	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
113e695d-5817-411c-ae91-3c5e7fb1446d	DAIANE PEIXOTO VARGAS	daianevargas	daianevargas	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
c3fb1cc9-9bcd-4172-b9c8-81d7b2ece203	DAIANE R. MARTINS ALEXANDRE	daianealexandre	daianealexandre	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
5f96115c-1d62-4fbb-8f48-7239a8ab84ba	DALVA ROCHA CRUZ	dalvacruz	dalvacruz	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
c221b0fe-7a44-4f0e-89c4-5e63ff858f0f	DANDARA MOREIRA GOULART	dandaragoulart	dandaragoulart	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
22b44784-4cfe-483d-8229-c861137b55f3	DANIEL RIOS PINTO RIBEIRO	danielr	danielr	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b051eb69-87da-4e64-9f2d-e9c43f4fadb2	DANIELA DO CANTO ROSSALES	danielarossales	danielarossales	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
54f9ed1d-a1fa-4a72-abc1-2553b89044ea	DANIELA DOS SANTOS FONTOURA	danielafontoura	danielafontoura	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
630f1028-2d5e-4aa2-828a-4d66eed809f9	DANIELA GAYER KRUGER	danielakruger	danielakruger	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
6a6e119e-bf76-41a3-8558-316dd1fd28cd	DANIELA GONCALVES RIBEIRO	danielaribeiro	danielaribeiro	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
bb4dbe18-6380-4c64-a3de-faa342f75b76	DANIELA NEVES PALMEIRO	danielap	danielap	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
50d3d7c3-5aa5-4042-bac9-dc1e877f262e	DANIELA PEIXOTO	danielapeixoto	danielapeixoto	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
d32bb058-cbcb-4eb9-a921-e07331cde91f	DANIELA PIVA TONATO	danielatonato	danielatonato	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
396a9e99-acc8-42a6-8f38-de2227c678fe	DANIELA RODRIGUES BRUM	danielabrum	danielabrum	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
fc5c43e8-c2c2-47be-a04a-a9f6311cd957	DANIELA SILVA DA SILVA	danielasilva	danielasilva	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
f81723d4-39b9-476a-b2c3-b0c33627e04f	DANIELE BOEIRA BENTO	danielebento	danielebento	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
9bb31653-9a0d-47cb-8d01-7bc64689ec28	DANIELE FARIAS ANSELMO	danieleanselmo	danieleanselmo	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
841a6e65-b3cd-4819-a90e-37db5e30e6fb	DANIELE FERREIRA ADAM	danieleadam	danieleadam	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
ca828209-c898-48a5-ace2-23cdf4f5ee09	DANIELE LANGUE VAN OMMEREN	danieleommeren	danieleommeren	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
391c19a5-fb5d-40ab-a55d-af8f2c835d29	DANILO LARROSA	danilolarrosa	danilolarrosa	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
fe045f20-d39e-40f9-9caf-b985079d1f6a	DEBORA DA SILVA AFONSO	deboraa	deboraa	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
0fe82310-b08d-48ad-9a7d-bad6c344e665	DEBORA DE OLIVEIRA LOPES	deboralopes	deboralopes	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
aa706712-57a2-410e-861c-4ae7f01fdd52	DEBORA PORTO ROSA	deborarosa	deborarosa	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
5d843f33-380d-4674-a842-ada094cee2f5	DECIO VALENTE RENCK	deciorenck	deciorenck	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
2bddae05-7aba-4038-8a2f-816fe36edd77	DEISE C. FONTOURA SCHWANKE	deiseschwanke	deiseschwanke	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b52d0787-75b5-4fb5-9e59-a18945bd8944	DEISE DA SILVA FERREIRA	deise	deise	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
6f13c10b-cd99-442f-b7ff-6b9627e7addc	DEJANIRA JORDAO LOPES	dejaniralopes	dejaniralopes	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
f73605dd-6a60-4d17-b966-7c3a11955dac	DELANYA DE SOUSA BRASIL	delanyabrasil	delanyabrasil	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
6d95e70b-6f28-470c-8688-e614e2d713d8	DENISE SAMPAIO SEDREZ	denisesedrez	denisesedrez	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
5ab00635-074b-4dc7-bf34-db479ec3c42d	DENIZE BRUM FONSECA	denizefonseca	denizefonseca	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
f58d5dc3-567f-4983-a769-ad6ca5999e7d	DIEGO GRESSLER	diegog	diegog	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
742a1888-5525-420c-a575-6da8027208f9	DIEISSON DUARTE GARCIA	dieissongarcia	dieissongarcia	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
d401a1a2-b67b-41c0-a5c6-a374d9bb0592	DIOGO DE OLVEIRA HOFFMANN	diogohoffmann	diogohoffmann	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
0c239b70-5450-47e4-ab03-6202f33a4c41	DIULY CORTEZ MENDES	diulymendes	diulymendes	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
8bbe724c-d58d-47cb-a630-eb5bb330cfb6	DIULY VENZKE DA SILVA	diuly	diuly	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
fcecca8e-d2f7-44fe-8e72-5df6d1506932	DOUGLAS NETTO DIAS	douglasdias	douglasdias	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
10d74c2d-8ed5-430e-ab46-ef3a22af641f	DOUGLAS RAMOS PRIETSCH	douglasprietsch	douglasprietsch	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
bd83d398-24aa-49ad-bf60-08bd6c362951	DRIELEN CHOLLET FONSECA	drielenf	drielenf	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
5c639dc0-1510-4875-9515-376fc2bd17cf	DUILIO SCATTOLIN	duilio	duilio	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
dd8fc8f6-dc5d-443f-9f1a-82cac7250f43	EDIPO DOS SANTOS SOARES	ediposoares	ediposoares	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
ecf9b0f6-3ed8-40d4-b8d8-551ab8e11ae9	EDSON DA SILVA BARBOSA JUNIOR	edsonjunior	edsonjunior	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
2aab8072-ad8e-4b88-91ef-9b63f92b34a5	EDUARDA AIRES FERREIRA	eduardaaires	eduardaaires	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
ad659728-437d-467d-87bf-f4b64d48ec53	EDUARDA LEROY D.S ACOSTA (JV)	eduardaleroy	eduardaleroy	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
9f26a54a-7b8c-4c78-acd0-10e42bd5588b	EDUARDA PIRES AMARAL	eduardaamaral	eduardaamaral	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
00ab0009-bacf-48c3-a377-53d7d693689e	EDUARDA VIEIRA BASTOS	eduardabastos	eduardabastos	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
e8c3f36c-d092-4e6f-9741-d4b60075b692	EDUARDA ZAFALON BORGES	eduardaborges	eduardaborges	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
ee3ba35f-1b05-4ec0-9ecb-6ee22ca15a90	EDUARDO CARDOSO BASTOS	eduardob	eduardob	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
ef20784d-e1fc-4b31-9c02-07a1befbdf80	EDUARDO DE FREITAS GOMES	eduardogomes	eduardogomes	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
89a0289f-a84a-4d24-bb85-617a8376f4d0	EDUARDO GEHLING BERTOLDI	ebertoldi	ebertoldi	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
a3bd9b71-83b6-4d50-9c15-597bc72b475a	EGIDIO MIRANDA	egidiomiranda	egidiomiranda	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
c534c2d2-afbf-43f6-b694-70e2263c5da0	ELANISA DE AZEVEDO PERLEBERG	elanisap	elanisap	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
73a2381a-e70b-4d96-9a34-f091494f486b	ELDESIA MACHADO MELO	eldesiamelo	eldesiamelo	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
7732ecd6-37d0-4faa-a8cb-35366e2b5162	ELEN FELIX  XAVIER	elenxavier	elenxavier	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
11de6b61-4253-4c33-88c6-8bcb06321afa	ELIANE AVILA DE MELO	elianemelo	elianemelo	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b055e5ae-bb4f-453b-91bc-8f07a209b981	ELIANE DA MOTTA CARDOSO	elianecardoso	elianecardoso	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
49d6be70-1450-4327-82e9-2eaaaf030223	ELIANE RODRIGUES TEIXEIRA	elianeteixeira	elianeteixeira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
16a75e51-d4de-4fe1-9cb7-d08106168a49	ELIEZER FERRONATO	eliezerf	eliezerf	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
e9fd2c26-1d41-4fb7-b4ab-fa7f899158a3	ELIS REGINA VAHL DIAS	elisdias	elisdias	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
7180c8ab-b588-4443-aa17-5ddc5b278216	ELISA DOS SANTOS ROCHA	elisarocha	elisarocha	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
c46b96f2-7991-48d7-9257-57286bbce470	ELISA NUNES DOS SANTOS	elisasantos	elisasantos	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
76ea80cd-6817-4053-81d7-2de2b644eead	ELISANGELA CORREA PENNY	elisangelapenny	elisangelapenny	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
c0ab32e7-064a-4475-b2bf-7269139031de	ELISANGELA DA SILVA BORGES	elisangela	elisangela	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
39ca9c69-688b-4929-a19f-15fdd8513334	ELISETE FARIAS MASC. ABREU	elisete	elisete	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
c0927171-1e6e-4aa8-8cad-06dd16b17e0a	ELIZANGELA PORTO AIRES	elizangelaaires	elizangelaaires	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
a4fd638e-5a65-4a3d-894f-1e8f33eef697	ELIZANGELA SANTANA ANTUNES	elizangela	elizangela	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
629d6b9d-29c9-4e16-8825-c63a96b842e9	ELOISA MUENZER HOFFMANN	eloisaoffmann	eloisaoffmann	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
be4aad89-02a5-418c-b445-61fa9fec136b	ELTOM CESAR DIAS RODRIGUES	eltomrodrigues	eltomrodrigues	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
81d534b7-6486-4869-8306-933b00fbc8c8	ELTON LUIS ULGUIM C. JUNIOR	eltonjunior	eltonjunior	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
400fd5ea-7302-4947-bf9b-e4412a43c22a	EMANUELE F. BARBOSA CARDOSO	emanuelecardoso	emanuelecardoso	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
f16cef98-3b7f-4957-b9d1-12250e1e5b6e	EMANUELE VASCONCELOS PAES	emanuelepaes	emanuelepaes	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
a6496eb4-80e4-4ef1-b269-57eed25efc4d	EMANUELE ZUMMERMANN OLIVEIRA D	emanueleoliveir	emanueleoliveir	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
19c2f73a-50a7-4181-8ec9-37504fdbbaba	EMERSON LAMADRIL VERGARA	emersonvergara	emersonvergara	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
4606e68e-819a-4935-9363-6c565b0a5c4f	EMERSON MATHEUS CAMPOS SOUZA	emersonsouza	emersonsouza	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
d0943d72-68cf-43f7-a160-0e9cbac7fdcd	EMILLY ESLABAO MACHADO	emillymachado	emillymachado	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
ea6d0a59-a462-4df2-8c0b-f7ebc21afc7f	ENALDA MENDES RIBEIRO	enalda	enalda	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
c0319817-c198-4bb5-bb69-5fa3e056f0bf	ENFERMAGEM-TI	enfermagem-ti	enfermagem-ti	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
8d11d02b-66df-4ec2-8ea3-30ff95d2a387	ENRIQUE SALDANA	enriquesaldana	enriquesaldana	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
a4ee081d-c72f-43db-b095-17975bcbe5fc	ENZO SILVA DA SILVEIRA	enzosilva	enzosilva	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
779e87dc-9dd3-407e-acc9-0e8fcb641b95	ERICK RODRIGUES DE FREITAS	erickfreitas	erickfreitas	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
c58842d4-8ce7-4311-be1d-13abdc1d9f47	ERICK SOUZA DIAS (JV)	erickdias	erickdias	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
1126fc90-9947-4aae-813c-17a9a0c29750	ERIKA VITORIA DUARTE D SANTOS	erikasantos	erikasantos	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
22627f6c-dd13-4f56-a6b0-8e4e09b68fd0	ESTEBAN KISS	estebankiss	estebankiss	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
004a4876-ddc1-42f5-9094-240d11cbd68a	EUGENIA DUCOS MARTINS MEDICI	eugenia	eugenia	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
f29d195c-8cb6-4670-a6e1-0a8faac276a7	EVANDRO COSTA CUNHA	evandrocosta	evandrocosta	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
cb513c6d-fbff-454d-a78d-51799e7cb91a	EVANIA MARTINS	evaniamartins	evaniamartins	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
3c7bb982-af8a-41f8-8759-3f0f74908b06	EVELYN CASTRO DA SILVA	evelyn	evelyn	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
24c7d033-313d-4a6f-bb29-8724bed51ce2	EVERTON PERSE DA SILVA	evertonsilva	evertonsilva	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
0516ef26-9264-4cae-9f2d-8e2bb8e0ffe9	EZEQUIEL PEDROSO MOTA	ezequielmota	ezequielmota	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
59fc6695-6cfe-4dde-84d9-d89d2a0aad3a	FABIANA DE MELO ROSA	fabianarosa	fabianarosa	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
befd8cc9-c9c0-4bd8-b1b0-457fac89744f	FABIANA FARIA SAMPAIO	fabianasampaio	fabianasampaio	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
ca55a7eb-fe5f-424d-acc3-053d456021f9	FABIANA FERRARI ALLEND	fabianaallend	fabianaallend	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
92ae9568-75f0-456b-beaa-22148bb59cce	FABIANA LINDEMANN C. SILVEIRA	fabianasilveira	fabianasilveira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
c8e22315-8ab8-4f41-b0f3-1dc9b906fe18	FABIANA SILVA D. SANTOS KRUGER	fabianakruger	fabianakruger	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
ede3cbb3-fb86-4dd0-a5f3-b797c87033f6	FABIANE AGUIAR DA S. CIPRIANO	fabianecipriano	fabianecipriano	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b71997e6-8c04-4ce2-8652-a925f829666b	FABIANE DA SILVA LEMOS	fabianelemos	fabianelemos	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
6b005425-5502-45f1-908c-ffb19d94a47c	FABIANE MACHADO ABREU	fabianea	fabianea	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
9993e19d-2124-4f01-80c1-d6174765833b	FABIANE NOGUES COSTA FLORES	fabianaflores	fabianaflores	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
f59fd1f1-8520-456b-a948-e5c05a985796	FABIANE RODRIGUES PORTO	fabianeporto	fabianeporto	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
e41a757a-18a1-423d-a506-c87dfe8613a8	FABIANO SILVEIRA DA COSTA	fabianocosta	fabianocosta	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
fc7b52e7-8b94-4c86-b2d3-693c487e2f71	FABIELE DIAS DRESCH	fabiele	fabiele	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
56b9dea3-81f6-4dc7-a544-6c415d0b7c45	FABIO DANIEL NEVES CARVALHO	fabiocarvalho	fabiocarvalho	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
94313689-1ebe-4bc9-8e0a-b70a5f948b17	FABIO DE MOURA PINTO	fabiomp	fabiomp	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
d4d4aef8-5d21-4e16-a5cf-4a32c2cec14b	FABIO FERREIRA DA CUNHA BRIAO	fabiobriao	fabiobriao	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b54541f3-6253-4a37-b5bd-8f9de5d276a9	FABIO MIGUEL B. PEREIRA	fabiopereira	fabiopereira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
a721dcf0-d4b2-4b2f-bfde-12ee8e0ded0a	FABIOLA DA SILVA LEMOS	fabiolalemos	fabiolalemos	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
73f733a5-2b14-49a3-86cc-0faf56ed00d4	FABRINE DUARTE ESPINELLI BRAGA	fabrinebraga	fabrinebraga	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
07a8f743-8c83-428e-958b-284fdf635e0c	FAGNER KLAIN SANCHES	fagnerklain	fagnerklain	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
824b6cc1-72f7-4efb-9c01-aef243b1b5e6	FATIMA VIEIRA ACOSTA	fatimaacosta	fatimaacosta	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
7e264d7a-00c6-4efd-b1c4-18ebf4eda9c4	FELICIA ROBERTA S. B. ANTUNES	felicia	felicia	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
d2ae67d2-dcb0-4b9c-ada4-d5fb6279e7b8	FELIPE AUGUSTO ROZALES LOPES	felipelopes	felipelopes	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
3dbbdb78-78c8-402a-83a4-eb231341475f	FELIPE CARDOZO RODEGHIERO	felipecardozo	felipecardozo	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
178fa73c-6c2d-4852-ac8c-4c019dd9d2d0	FELIPE DA SILVA CAMACHO	felipecamacho	felipecamacho	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
c2ed9ddf-e4e6-4233-8585-6ea928068646	FELIPE DO NASCIMENTO DOLZAN	felipedolzan	felipedolzan	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
6b3554af-2436-4d08-9fea-289b51c16fec	FELIPE DONATO FERREIRA	felipeferreira	felipeferreira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
8cd2f33f-5f22-496d-8499-9c2b0efde651	FELIPE FAGUNDES DA SILVA	felipesilva	felipesilva	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
a3ddeb47-021d-4b36-9de0-ed4eb616ac03	FELIPE JORGE PEREIRA (J.A)	felipepereira	felipepereira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
ac60027f-a1cd-4336-8193-e572e0cbbe13	FELIPE RANGEL PEREIRA	feliperangel	feliperangel	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
8180798b-846f-443f-9e53-a9665ecda28b	FELIPE SEDREZ DOS SANTOS	felipesantos	felipesantos	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
c056c442-9122-45dd-a144-13268d6a9c66	FELIX ANTONIO INSAURRIAGA	felix	felix	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
214cf510-1a07-4453-87ef-76a35a8605b7	FELIZARDO MELO DIAS	felizardodias	felizardodias	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
dd44ceaf-e9a2-4a81-bf71-b4168e4b6d72	FERNANDA BURLANI NEVES	fernandaburlani	fernandaburlani	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
0b47e30f-088f-4f78-a28f-502f75aec168	FERNANDA CORREA DA SILVA	fernandacorrea	fernandacorrea	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
ae8675bf-8a93-4a88-9d0c-3c0d669ab391	FERNANDA DE ANDRADE RIJO	fernandarijo	fernandarijo	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b5be8b37-2f2c-49f3-96ec-23a2dc831ffc	FERNANDA DE MELO JAQUES	fernandajaques	fernandajaques	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
1ce6c143-5016-4feb-a63f-1a90e3573533	FERNANDA DIAS ALMEIDA	fernandaalmeida	fernandaalmeida	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
819dffad-e193-44a6-a826-b60536e3f6d4	FERNANDA G. FOUCHY DAS NEVES	fernandaneves	fernandaneves	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
6799e8e0-d9e5-4795-8c2d-d74a68266456	FERNANDA HERNANDES DE VIEGAS	fernandaviegas	fernandaviegas	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
610a9faf-d578-493b-9a42-ef1f5d658d59	FERNANDA LARANJEIRA TARQUINO	fernandat	fernandat	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
24976be8-6936-413a-b9fb-cea613a11f41	FERNANDA M. CORDEIRO	fernandac	fernandac	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
75e41b83-97b3-4647-8cf7-ba02a3bb4ca5	FERNANDA MACHADO PLAMER	fernandaplamer	fernandaplamer	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
5c017f61-2930-458a-a144-ce76a1aea37d	FERNANDA MADRUGA STORNIOLO	fstorniolo	fstorniolo	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
8d849271-fabc-4033-9f1a-3fb40d494761	FERNANDA NIZOLI NUNES	fernandan	fernandan	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
dcc28c64-c612-4179-9644-dbd36a7280b0	FERNANDA NUNES PINTO	fernandapinto	fernandapinto	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
616192b5-c908-4268-aa1a-4e735eba0d59	FERNANDA R. CRUZ DE LACERDA	fernandalacerda	fernandalacerda	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
c3c4f484-b55e-475b-a1f1-98be0a5f740a	FERNANDA SILVA DIAZ MARTINS	fernandamartins	fernandamartins	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
26b6cbc0-fcb8-477d-b1cd-f454df2c099c	FERNANDA TEIXEIRA	fernandate	fernandate	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
4c3131de-2615-469c-b169-87b918f8e05d	FERNANDA USTARROZ	fernanda	fernanda	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
7c5bc445-be04-4373-9dea-ed3249c1bee1	FERNANDO BEHRENSDORF REIS	fernando	fernando	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
52669e93-4b0e-40ad-985e-bba8320c4fbb	FERNANDO E. DE VASCONCELOS	fernandov	fernandov	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
781fd31e-1c53-4afd-8245-5c1498e5bb79	FERNANDO MERONI PICANÇO	fernandomeroni	fernandomeroni	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
8cdf3b7f-7972-4d02-b996-512eacaf89cf	FERNANDO PASSOS DA ROCHA	fernandopassos	fernandopassos	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
7a159107-d260-49b8-963e-354ed917c24c	FERNANDO WOHLFEIL	fernandow	fernandow	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
fbcdb703-408c-4460-927d-b0b83dd75cc2	FILIPE CASTRO ALVES WESSELY	filipealves	filipealves	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
ec8be224-2e78-42c3-b616-ae280bdb3bc1	FLAVIA A. DE AS B. E. DA SILVA	flaviasilva	flaviasilva	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
fde23943-ae44-4d45-b441-ab6f6109dea4	FLAVIA DE MAGALHAES SOARES	flaviasoares	flaviasoares	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b2c2e62c-3787-4185-b0b8-206e6d58153b	FLAVIA PEDUZZI YURGEL	flaviayurgel	flaviayurgel	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
47b54836-ea66-446b-9077-1b542dcf9e29	FLAVIO SERGIO CHIUCHETTA	flaviosc	flaviosc	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
caeaf0af-842f-4543-ae95-70611021e63f	FLORA INES MATHIAS COSTA	flora	flora	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
7b8f0523-4e21-42c4-b243-8d4c4d26c81e	FRANCELE DOUGLAS LANER MACEDO	francelemacedo	francelemacedo	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
a84dbf34-c748-49f7-b2a1-23dca2219a80	FRANCESCA KASTER P.VASCONCELOS	francescakaster	francescakaster	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
87fe76f0-624f-4041-bc05-4cd87d837128	FRANCIELE GONÇALVES	francieleg	francieleg	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b5f6f922-a84c-4f9d-abb9-f5f09f441574	FRANCIELE GONCALVES  HELWIG	francielehelwig	francielehelwig	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
37079a1d-c1e1-48ee-bc1f-9845094b407a	FRANCIELE ROSA MEDEIROS	francielem	francielem	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
e848df77-1122-48c4-bc1a-971b02e2ccb1	FRANCIELE TEIXEIRA PERES	francieleperes	francieleperes	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
e08f7721-0dcd-445e-be83-f997842076b7	FRANCIELLE NOVINSKI MACHADO	fmachado	fmachado	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
57b2619a-2f3d-410c-baf8-798eebf8c3cc	FRANCIELLE ROSA BORGES	francielleb	francielleb	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
1f76e07a-185b-4dc5-9dfb-fadc1302ca33	FRANCIELLE ROSA DE MEDEIROS	franciellem	franciellem	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
6f9b91b0-6ebf-41a8-9c0c-99bedb492666	FRANCINA MAYER DA ROSA	francinarosa	francinarosa	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
20b3a57e-04a4-4c72-873c-339881787aff	FRANCINE B. MEDEIROS PEREIRA	francinep	francinep	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
c70d2834-7b91-432c-bead-a40fe40f5ff2	FRANCINE BARBOSA MARTINS	francinemartins	francinemartins	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
c934f062-92a5-47d2-8aa2-1d356c34eef3	FRANCINE JULIANO MOITA	francinem	francinem	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
e5b47cde-6a72-440a-b164-e0053c0a7cd2	FRANCINE XAVIER DA CUNHA	francinecunha	francinecunha	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
6748df8d-ee6a-4305-97a6-f08f0e3bdfd1	FRANCINI DE MORAES LACERDA	francinilacerda	francinilacerda	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
1af43529-9072-4950-8938-654d8d8b4e40	FRANCISCA A. C. D S. KUTSCHER	franciscak	franciscak	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
9ef65170-8d4f-4378-b4f5-f5f9c7d9a334	FRANCISCO SANTOS DE ALMEIDA	falmeida	falmeida	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
7c51a8d4-0156-4ab2-8367-ecb305e7c72f	FRANCISCO XAVIER DE ARAUJO	franciscoxavier	franciscoxavier	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
15b894b6-0617-41ba-ab96-de3a69e6f4cd	GABRIEL ALCANTARA DOS SANTOS	gabrielsantos	gabrielsantos	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
4ccafe5a-d102-431e-adf8-8f53f84258ab	GABRIEL ALMEIDA	gabrielalmeida	gabrielalmeida	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
28166cb3-14ed-40ce-8e11-ae19647a6e02	GABRIEL DE SOUSA PETRO	gabrielpetro	gabrielpetro	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
af29f602-e675-41cb-8ef3-bf8578e174be	GABRIEL DE SOUZA G.SOARES (JV)	gabrielsoares	gabrielsoares	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
164f6b25-f13a-4718-a747-71bc85c89815	GABRIEL REBOREDO SCHMIDT	gabrielschmidt	gabrielschmidt	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
ae43e4a8-601e-4b41-a045-22e36eec3f4f	GABRIEL STANDER FERREIRA	gabrielferreira	gabrielferreira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
5fa2c461-30ff-4ef7-9bbd-d614d17cb0fe	GABRIELA CUBA KURZ	gabrielakurz	gabrielakurz	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
f10d3c9f-404e-4bfc-a12b-2e02c1690325	GABRIELA DIAS DA ROSA	gabrielarosa	gabrielarosa	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
e8ee1882-15f8-4baf-8254-f9f83e47be42	GABRIELA FURTADO	gfurtado	gfurtado	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
c116e47e-3ba3-4d48-9b31-cc2bb592b6b0	GABRIELA GIACOMIN	gabrielag	gabrielag	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
d2d8013a-929f-4579-b733-9f2eed9bce58	GABRIELA HOBUS DA SILVA	gabrielahobus	gabrielahobus	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
a7c1f38f-10de-40a7-9d39-698e187c221b	GABRIELA PROENCA OLIVEIRA	gabrielaproenca	gabrielaproenca	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
bfc9ce7b-fb87-4e60-ae29-c72893286d8e	GABRIELA SCHIAVON NUNES	gabrielanunes	gabrielanunes	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
7d3a2d28-3db0-4032-b7be-4bd326a20efb	GABRIELLE SIAS COSTA	gabriellecosta	gabriellecosta	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
088711be-bb5d-4ad5-a934-f2bf47eecfa8	GANDHI ROCHA CAMPOS	gandhirc	gandhirc	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
f72f105c-ec2d-43a8-9c3c-8a3860f918ef	GEOVANA DA SILVA MEDEIROS	geovanamedeiros	geovanamedeiros	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
7aab3eed-0e59-4ae2-b56c-cc21d5432647	GESSIANE DOS SANTOS GAIA	gessianegaia	gessianegaia	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
4f71ba91-7520-4ed5-ba80-289df3539178	GESSICA SILVA MORENO	gessicamoreno	gessicamoreno	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
a60382ff-9448-4ff3-8146-585c75e0836d	GIACOMO FARIAS TRAMONTIN	giacomo	giacomo	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
ec89632a-0682-4159-ab5a-6a85f3111dd9	GICELDA BARBOSA  BUENO	giceldabueno	giceldabueno	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
e35170f5-ac51-4b1c-85e8-ba404f1bec74	GILBERTO EDUARDO SILVA ALVES	gilbertoalves	gilbertoalves	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
30bc4c6d-38b6-4013-a6ad-4e3abf125ee0	GILBERTO LUIS BRAGA FAGUNDES	gilbertobraga	gilbertobraga	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
052413e8-2cb6-4e5e-9c04-a97b031582d9	GILCA COSTA NACHTIGAL	gilca	gilca	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
3da44be5-c7a7-4b80-841f-1728190714e4	GILCIANE ANSELMO DA COSTA	gilcianecosta	gilcianecosta	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b2314e8a-5cf2-476b-a86b-c92b403db99b	GILDA RAFAELA DA SILVA VIEIRA	gildavieira	gildavieira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
7bcd8d43-22fd-4ed7-8eac-713563562d9d	GILMARA BEZERRA DA C. BILHALVA	gilmarabilhalva	gilmarabilhalva	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
25884af9-cb54-4de0-b770-bc69e2b890c4	GILMARA NOLASCO BILHARVA	gilmaranb	gilmaranb	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
9466ddb1-7a90-42d5-89b2-1bf9091a25ab	GILSOMAR XAVIER DE MOURA	gilsomarmoura	gilsomarmoura	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
02431085-3a02-44e0-9d4f-06725bfd60cc	GILVANA MACHADO LIMA	gilvanalima	gilvanalima	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b4d79b5f-2c1f-4caf-9dd4-d791a47891f5	GILVANE LUZ CRUZ	gilvanecruz	gilvanecruz	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
30dd3729-28ce-4447-91b4-de0ee9c9da4e	GIORGIA BASTOS BIAZUS	giorgia	giorgia	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
e5c90a3b-8d28-481a-a9dc-5c76df425c24	GISELE CARDOSO DA SILVA	giselesilva	giselesilva	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
ba88404d-581f-4f2a-8e23-d5ff61484b1b	GISELE CHRIST RIBEIRO	giselechrist	giselechrist	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
9ca3255a-9911-42e0-8b5e-852f70a12295	GISELI D.S DA SILVEIRA (J.A)	giselisilveira	giselisilveira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
227e3613-c120-4510-aa10-6e09da73f1cc	GISLAINE SILVEIRA DE VARGAS	gislainevargas	gislainevargas	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
119685cb-7ef7-4d93-98dd-9685d3e54c98	GIUSEPPE MORALES GENTILINI	giuseppe	giuseppe	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
921ce021-0842-4025-aa87-33d6704a8612	GIZELE DE MORAES LISBOA	gizelelisboa	gizelelisboa	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
99d134af-7083-4848-bbce-b7aa548c9970	GIZELE GARCES DO AMARAL CARDOS	gizele	gizele	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
7b9ab35b-ef8e-4e72-ae23-a1ae4a1d0406	GLACI DE OLIVEIRA RODRIGUES	glacirodrigues	glacirodrigues	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
ea89c9ca-66f5-4680-b57c-515dc0d11a12	GLACIELLE REBHAHN TROGILDO	glacielletrogil	glacielletrogil	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
5bbef783-66bc-49be-b51b-8b12776e27b7	GLADIS LIMA PINHEIRO	gladispinheiro	gladispinheiro	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b826c239-2e3e-4f0d-bf25-d3989a225006	GLAUCIA ALVES DE CARVALHO	glauciac	glauciac	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
dd352d8f-a6c7-41e1-8cb9-a9fdcfc0d96b	GRACIELA MESQUITA NUNES	gracielanunes	gracielanunes	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
defed1e8-d6a0-4809-84c9-36f0ecc9b962	GRACIELE MACIEL FREITAS	gracielefreitas	gracielefreitas	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b76264da-24b3-47cf-88b5-8dc9303009c7	GRACIELE MENDES DA SILVA	gracielemendes	gracielemendes	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
6fd41255-55d3-4da0-9fc9-97eb54cf894f	GRACIELE PEREIRA DA SILVA	gracielesilva	gracielesilva	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
feca88ef-7b7e-4e9d-a102-2e0fcf5837eb	GRACIELE WESTFALL DOS SANTOS	gracielesantos	gracielesantos	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
5d0461b4-d973-4f47-8729-1d0ade4d1c88	GRAZIANE DA SILVA RODRIGUES	grazianer	grazianer	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
f6a8714c-8899-4c0e-aefc-029ceb087b42	GRAZIELE FUHRMANN MULLER	grazielemuller	grazielemuller	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
e50f2330-6156-40aa-b87b-c52a7b762642	GREGORY JOHNSONN KOLOSQUE PLA	gregorypla	gregorypla	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
043f925a-58e3-4f59-a3b6-2906c53d798a	GREICE DIAS	greiced	greiced	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
912f9168-f059-4361-8eac-9a357c197850	GREICE MONKS NEVES	greiceneves	greiceneves	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
9ae01f9f-826b-4c1f-82e8-ae6d520ea9e5	GUILHERME DE MARCO ANTONELLO	guilherme	guilherme	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
9e0e69f5-5ad2-433d-a27e-83cbca83b5b9	GUILHERME LINN PROMPT	guilhermeprompt	guilhermeprompt	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
c98d3ebf-6bd8-4a44-86f6-3d7d19b44f6b	GUSTAVO BASILIO CARDOSO	gustavocardoso	gustavocardoso	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
7d837396-5a4f-4da5-8e02-eac17c518ad9	GUSTAVO DA SILVEIRA FERREIRA	gustavoferreira	gustavoferreira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
d3630739-a6f3-4492-b5d1-641f79a28c24	GUSTAVO DOS SANTOS ISLABAO	gustavoislabao	gustavoislabao	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
bec30932-c04e-4198-9ae6-e1a3949f7438	GUSTAVO GONCALVES TERRA	gustavoterra	gustavoterra	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
831aa71d-37f0-4b98-9da4-596d3469b715	GUSTAVO GONZALES REAL	greal	greal	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
9929226f-082c-41fa-99bc-51029b6e241b	GUSTAVO LAPUENTE MATOZO	gustavomatozo	gustavomatozo	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
8aa0afff-984c-4e0e-a7e9-51c2e288e09b	GUSTAVO PEREIRA ZERWES	gustavozerwes	gustavozerwes	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
02c90d28-ea86-4bfe-8f2c-5fc3a0cc9567	GUSTAVO RAUPP HOFFMANN	gustavorh	gustavorh	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
ff5490f0-7b49-4c87-afec-044cc711c18c	GUSTAVO RICARDO HOFFMANN NUNES	gustavonunes	gustavonunes	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
a5044a64-141a-4d2a-a97a-710c9731b8dc	HE - HOSPITAL ESCOLA	he	he	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
a3954434-5de2-4c2b-95bd-98739a698abd	HEITOR M. LORRAN P. DE ARAUJO	heitoraraujo	heitoraraujo	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
881962b6-6ef3-41a1-9d54-396073bbcfcd	HELENA ROTTA PEREIRA	helenapereira	helenapereira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
d6332406-8125-4283-b737-acd13eb48877	HELENA SILVA GARCIA	helenagarcia	helenagarcia	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
79847429-f5ba-4923-a166-70e0df4e9072	HELENA SOUZA VAN DER LAAN	helenavdl	helenavdl	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
81b24eba-b6cb-4c74-95f9-9af8b4a3a28c	HELENICE SOARES RODRIGUES	helenicesoares	helenicesoares	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b062fe49-fad0-4739-86e9-508a30a5dc47	HENRIETE FEIJO DA ROSA	henrieterosa	henrieterosa	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
530b44fd-fb4a-4f86-b07e-f4ef451d155b	HENRIQUE DAS NEVES TAVARES	henriquetavares	henriquetavares	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
0aa10e2b-0f30-4684-82a6-1216febbb6fd	HENRIQUE DAS NEVES TAVARES	desativado1	desativado1	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	f	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
bbde608d-42b6-4445-bbaf-14098fe803da	HENRIQUE PEREIRA PINHEIRO	henriquep	henriquep	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
d54daeef-ce37-4ed0-bbf5-42fe0845a1b1	HENRIQUE PEREIRA SOUTO	henriquesouto	henriquesouto	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
374a3277-f5af-4cc9-91cf-53f24e1c2cf0	HENRIQUE SEUS CARUCCIO	henriqueseus	henriqueseus	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
55ed82f3-71fd-47da-aa27-978aba786d8f	HERICK A. ESCOBAR DA SILVA (JV	hericksilva	hericksilva	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
97baeecd-d28e-4de1-a9be-950d6bf1176a	HERISON DA SILVA BILHALVA	herisonbilhalva	herisonbilhalva	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
60a887d6-63c5-4541-b725-20da2388ce24	HIURI MARTINS SILVEIRA PEREIRA	hiuripereira	hiuripereira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
a7b9e3b5-8f9b-4a3b-996f-9ba289dd2c9f	HUGO MOISES CAMARGO FERRAZ	hugoferraz	hugoferraz	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
40158321-9827-4dd7-be45-a2dd3b2dbdd3	ICARO D AVILA VITORIA	icarovitoria	icarovitoria	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
6bc3b3d1-abf8-4465-b1b4-ada62fe9c887	IONARA LOPES SILVEIRA	ionarasilveira	ionarasilveira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
d09fbcd9-0bf5-4520-9647-30346479c21a	IONE CUNHA RODRIGUES	ionerodrigues	ionerodrigues	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
9b5489cf-733c-436b-a9e7-933f0bb23aed	ISABEL CRISTINA PEREIRA VARGAS	isabelvargas	isabelvargas	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
14770768-ddb9-48fa-a283-a55e725ce41b	ISABEL CRISTINA VOLZ MULLER	isabelmuller	isabelmuller	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
5cb1a326-7689-47fe-b616-bea62e0b49aa	ISABELA MARQUES	isabelamarques	isabelamarques	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
f972b1d6-6a72-4a8a-99da-f6f7d2f689f6	ISABELLA FERNANDES DE MORAES	isabellamoraes	isabellamoraes	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
176a1086-23d8-456c-8d44-ebf0f4bca69d	ISABELLA SILVA PELUCIO FALCÃO	isabellafalcao	isabellafalcao	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
21ec7e5a-9164-4299-b7bb-21d45f9711f1	ISADORA M. SATTE ALAM	isadoraalam	isadoraalam	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
20e50cb8-b529-4910-86cb-5e870760a8a8	ITALO REIS SOARES	italosoares	italosoares	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
7c8e657e-de06-4241-9a7d-c9d024517170	ITATIANE DO AMARAL CAVALHEIRO	itatiane	itatiane	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
96d91ace-3843-4a2e-95a2-8d73e69503de	IURI JIVAGO LEITE GUTERRES	jivago	jivago	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
520d936d-4801-4edd-b6e5-6ecad8a5f97d	IVANA	ivana	ivana	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
053a4e0f-7f96-4658-8025-81a74066542b	IVANA GAIA DOMINGUES	vianadomingues	vianadomingues	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
1a9adc63-9cea-43f2-a80e-77fd04671ac3	IVANIR LIMA DA SILVA	ivanirlima	ivanirlima	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
97fdcccd-547d-411c-a995-88e0267212e8	IZABELA FERREIRA SPINOLA	izabelaspinola	izabelaspinola	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
5979e245-d1ed-4b0c-8a35-2b1eb7496d7b	JACKSIELY ZUCCO	zucco	zucco	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
535805e4-3ad5-4f59-ad04-f5b3b3b4b4bb	JADERSON LUCAS DOS SANTOS	jadersonsantos	jadersonsantos	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
bc246e56-b3ea-4194-9981-3dac9b565bf8	JAIANE ULGUIM RIBEIRO	jaianeribeiro	jaianeribeiro	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
13ba1206-e1be-490c-83d4-58e8a8da0d93	JAINE DE LIMA SILVEIRA	jainesilveira	jainesilveira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
f196b342-c6ba-4b9a-a84c-f231686af26b	JAMILA HUSEIN IBRAHIM MUSTAFA	jamilam	jamilam	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
fb4fb03f-d655-43b9-a50b-2159fbed6757	JAMILA SOARES DA S. PRESTES	jamilaprestes	jamilaprestes	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
6bb04059-51b7-4e4d-aa86-80e1e1d1898a	JANAINA AMARAL DE PAULA	janainapaula	janainapaula	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
c802312e-2189-4bdd-b2b8-ddc018a1e2fe	JANAINA FERREIRA SOARES	janainasoares	janainasoares	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
fe5954d5-7094-4fbf-bc01-3a8c1ab849c9	JANAINA VALLY (ESTAGIARIA	janainav	janainav	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
67f2c734-cfe9-4fa5-956b-f2a95484e744	JANE MARIA RIBEIRO RODRIGUES	janerodrigues	janerodrigues	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
ce846cdf-0da3-4a64-8ef4-736350bf3f7d	JANIELE CRISTINE PERES BORGES	janieleborges	janieleborges	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
96d9145c-e365-472d-aed5-3f7d8e7d4e43	JANINE MENDES MACEDO	janinemacedo	janinemacedo	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b12948e5-13f0-4f52-9b77-ede36648835f	JANINE PIEPER ALDRIGHI	janinealdrighi	janinealdrighi	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
e4de12af-1af9-4271-b1b5-d68d136033d8	JANU RANGEL ALVAREZ	janu	janu	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
6f126c76-3713-4d06-81da-997c4035b474	JAQUELINE BORGES GOULART	jaquelinegoular	jaquelinegoular	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
4b83b001-1a02-4d88-89dc-f705aeb80d50	JAQUELINE C. M. MERSEMBURGER	jaquelinecm	jaquelinecm	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
8288210f-254b-42f8-bd87-d077f5d082d2	JAQUELINE CUIMBRA DIAS	jaquelinedias	jaquelinedias	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
7ecc35ff-80d2-432a-83f8-dcdfc48e0e4a	JAQUELINE DA SILVA ROSA	jaque	jaque	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
4bb1c739-4caf-4fec-9ea5-ef6ee2632e9f	JAQUELINE DE OLIVEIRA FONSECA	jaquelinef	jaquelinef	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
2b9cc19f-f7aa-4dfc-84ef-cee6c59506b9	JAQUELINE FRANK SOARES	jaquelinesoares	jaquelinesoares	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
498706b6-a9f4-4b24-a859-c4f07acdb0b9	JAQUELINE GARCIA DA SILVA	jaquelinesilva	jaquelinesilva	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
a7cb5e49-736e-42ca-88f1-98f6443ad081	JAQUELINE GONCALVES DOMINGUES	jaquelinegoncal	jaquelinegoncal	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b7ce860e-3996-45f2-941e-3b21945b7981	JAQUELINE NUMANN LEMES	jaquelinelemes	jaquelinelemes	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
5ce48d32-e869-400b-bf21-b102be18f20e	JAQUELINE SIEFERT	jaquesiefert	jaquesiefert	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
244c5331-3b78-4b6a-9fc8-aea78781b1bd	JAQUELINE VALENTE RODRIGUES	jaquerodrigues	jaquerodrigues	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
c7d4034f-850a-44a8-ad28-a9bc48f84b5c	JEAN MARCELL CUNHA DA SILVA	jeanmarcell	jeanmarcell	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
241a9f99-0d8c-4d80-bd41-ac9704ec1728	JEAN MICHEL RUCHEL VRAGUE	jeanvrague	jeanvrague	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b2a88ed9-c9f4-48e3-8b2a-abf5e9720324	JEFERSON RODAN DE SOUZA	jefersons	jefersons	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
1f981d19-f3f0-4506-a386-087f362b8e85	JENIFER RODRIGUES FIGUEROA	jeniferfigueroa	jeniferfigueroa	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
10b8f0de-f4fc-433d-89cb-90e963b3f0e0	JENNIFER CORREA	jennifercorrea	jennifercorrea	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
2ad756e4-05dc-4d87-bdb1-443e4b480adf	JENNIFER DE AQUINO COLTRO	jennifercoltro	jennifercoltro	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
3b42cc55-746b-4291-ac32-7502dcf713e9	JENNIFER EICHHOLZ BUBOLZ	jennifer	jennifer	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
43adb74f-a51e-46da-a4fa-876ae70fb437	JENNIFER GUEDES FRANCISCO	jenniferguedes	jenniferguedes	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
f97c02e2-efcf-4a15-83b4-b88dfd8ebbc7	JERUSA DE AVILA CARDOZO	jerusacardozo	jerusacardozo	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
072cf6d0-7e47-421f-9aa3-e88d0ffa7bf0	JESSICA AZAMBUJA	jessicaazambuja	jessicaazambuja	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
201f7c33-937f-426a-a456-465ad0f9428b	JESSICA BISPO JACONDINO	jessicab	jessicab	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
5d36fa25-1fdc-495a-9952-978adc592949	JESSICA DA SILVEIRA SILVA	jessicas	jessicas	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
9658f187-bdef-4734-9507-45ff9a318d88	JESSICA DE OLIVEIRA BILHARVA	jessicabilharva	jessicabilharva	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
ce6ad118-7e7f-4f9a-a67d-f8460596c063	JESSICA F. FERNANDES RODRIGUES	jessicaf	jessicaf	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b88bea1b-e051-44c0-a569-843d0fc16313	JESSICA FIGUEIREDO FRANCK	jessicafranck	jessicafranck	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
d262d0c7-91b8-4f56-989c-f554f43bee60	JESSICA MOTA DA ROSA	jessicamota	jessicamota	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
aae1bb7e-49e3-495e-a5dc-adecc78146af	JESSICA NUNES CASTILHOS	jessicacastilho	jessicacastilho	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
2e8a1afd-15d6-4e8a-8583-cb70b6d3a1af	JESSICA OLIVEIRA LEITAO	jessicaleitao	jessicaleitao	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
e1510a02-ccf8-4f6b-83eb-44c2f3c4e63f	JESSICA PEREIRA QUINTANA	jessicaquintana	jessicaquintana	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
c315e304-6ee9-45b7-98ff-f589c0591c3d	JESSICA ROSA PEREIRA	jessicarosa	jessicarosa	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
d8c32c8b-fd99-444d-8aca-6ead1d3ac118	JESSICA SANTOS DA SILVA	jessicasilva	jessicasilva	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
0d557cc2-640b-43b3-9810-68d455e6d015	JESSICA STEUER  MENNA	jessicamenna	jessicamenna	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
21e69c8d-d9f0-4de4-bdad-c7fa7b0ee7d1	JESSICA TEIXEIRA RODRIGUES	jessicar	jessicar	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
c95e3b0f-edca-47b7-a9f0-2428cccff118	JEVERSON  PUGLIA  MENARE	jeversonmenare	jeversonmenare	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
77bb1f53-1fda-4102-bcf8-96509c095bce	JOANA BEATRIZ YOUNAN DA SILVA	joanas	joanas	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
d54addb3-5aff-420e-bd43-404b9f14be4d	JOANA VITORIA C. DE A. PEREIRA	joanap	joanap	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
85ed4a12-acab-4040-9f08-3967d696cc87	JOAO CARLOS BANDEIRA AFFONSO N	joaoneto	joaoneto	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
3c6e9d4d-5796-4b25-b350-9b565c2a40c0	JOAO FERNANDO FURTADO GODINHO	joaog	joaog	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
236535b4-d5e6-40ef-ad3d-6342f61cbcef	JOAO GABRIEL DUARTE SIQUEIRA	joaogs	joaogs	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b16e0b98-d39c-464d-ac3e-bed834c6447f	JOAO IVAN LOPES	joaoivan	joaoivan	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
377e67c9-765c-45f8-8949-c104df79d237	JOAO IVAN LOPES JUNIOR	joaojr	joaojr	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
a5b0981f-d800-4a2f-8540-744e89b6c06c	JOAO JESUS FONSECA DOS SANTOS	joaojesus	joaojesus	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
38476c98-862c-43eb-a0ca-5aed2bb41f66	JOAO PEDRO M. LIMA	joaolima	joaolima	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
60fc9f74-48cc-4696-86d6-b740eaedb376	JOAO PEDRO PEREIRA L. MARQUES	joaopedro	joaopedro	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
7a9136ff-4328-45c4-9b2a-315b126b63ea	JOAO PEDRO SOARES MEDEIROS	jmedeiros	jmedeiros	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
f3011555-46f8-4dfe-a231-b5a7b8a14bbd	JOAO RICARDO CARVALHO MEDEIROS	joaomedeiros	joaomedeiros	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
5e3a63f6-db3e-4104-9308-ebb18efe766a	JOAO RONALDO LOURENCO	joaolourenco	joaolourenco	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
303d14e0-fd09-41e9-bd06-1d8ac0a91983	JOAO VICTOR SINOTT CARVALHO	joaocarvalho	joaocarvalho	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
42e5c91b-752d-4115-9883-ac4ecb78b29e	JOAO VITOR MAXWELL GUEDES	joaoguedes	joaoguedes	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
c5854797-fb09-48ec-abea-991dba6b7b9f	JONATHAN DA ROSA BRITO	jonathanbrito	jonathanbrito	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
0f8962f0-0d6f-4695-87e8-f6110c28b021	JONI RAFAEL BUENO NUNES	joninunes	joninunes	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
febe650f-899c-4ed7-b6fc-b7ebbcb72bda	JORGE LUIZ SENA ROCHEL	jorgerochel	jorgerochel	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b451ecd0-4a83-412b-b6e9-c45410ca1a5b	JOSAYRES ARMINDO BUSS CECCONI	cecconi	cecconi	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
2a774593-cd0d-41ab-9151-3eed09090598	JOSE ANTONIO MIRANDA ABRANTES	abrantes	abrantes	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
fb8bad2f-4ce9-4409-aefe-2db8ff125d16	JOSE AUGUSTO ABDALA DA GAMA	josegama	josegama	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b6ae21d9-61d3-46cc-8d10-b042d6687dca	JOSE AUGUSTO ABDALA DA GAMA	joseabdala	joseabdala	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
8e22a11a-3ded-45e7-b34f-f0f6decc73f2	JOSE AUGUSTO FRONER BICCA	bicca	bicca	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
c059fad5-b721-408c-aed0-44bf8ad10cc5	JOSE AUGUSTO G. FERNANDES	josefernandes	josefernandes	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
61f2842f-6c91-485e-9bae-b370b36ad5cc	JOSE CARLOS BALDEZ DE OLIVEIRA	joseoliveira	joseoliveira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
0cc9c936-7f89-4d98-9b80-421acfcdfd38	JOSE IGNACIO TAVARES XAVIER	joseignacio	joseignacio	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
dd866a24-d1c6-4fe7-9f9c-0a04f8783779	JOSE PEDRO MOREIRA	josepedro	josepedro	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b26db8bd-f36a-426d-b5dc-197453e8e6f6	JOSIANE CANEZ FARIAS	josianefarias	josianefarias	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
212f0c62-eae0-428b-8ef5-4d2c19cca9a6	JOSIANE DA SILVA HESS	josianehess	josianehess	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
e80bf336-aa7b-4df8-b1e3-6c9b1d61282f	JOSIANE DE NICOL BASTOS	josianebastos	josianebastos	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
3f40f40d-1be6-4ca9-8ee7-a587c1e3cf44	JOSIANE DUTRA GOMES	josianegomes	josianegomes	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
7544a898-f128-4b0a-ae26-257f56f2a0a5	JOSIANE JAINE CARVALHO	josianej	josianej	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
47a5776d-3cd6-49dc-af87-e4ba61870873	JOSIANE MORALES RUBIRA	josianerubira	josianerubira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
45c9abad-b9e2-4ebc-8472-8686696e9dd0	JOSIANE SANTOS DA SILVA	josianesantos	josianesantos	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
ab18ad68-c491-4a27-ae4d-d1bcd6a0131a	JOSIE BARBOSA BANDEIRA	josieb	josieb	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
f67bb788-3463-45ba-826a-cd63ff33db6e	JOSIELE CAVALHEIRO	josielec	josielec	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
de193306-ed34-4e43-b805-60dc7203407e	JULCE CLEIA VITORIA	julcevitoria	julcevitoria	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
59e4872e-386d-4ff2-97f0-bb66dccc7ee8	JULCEIA ADRIANE VIEGAS PEREIRA	julceiapereira	julceiapereira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
1f8490b8-7b50-42bd-b5fa-7c502326fee8	JULIA AFONSO CASTRO	juliacastro	juliacastro	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b694f11f-f94d-4dc7-a736-4ec2e9146e53	JULIA ARAUJO DA SILVA	juliasilva	juliasilva	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
748c1e4a-ef04-4d45-81aa-ae600f00c758	JULIA ARRIADA CABREIRA	juliaarriada	juliaarriada	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
e594a939-ec26-493b-a247-fd34dfcf3da5	JULIA DOS SANTOS PEREIRA	juliapereira	juliapereira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
018fff6f-8f86-406d-a221-c78bee062535	JULIA G. MATIAS HENZEL DA CRUZ	juliacruz	juliacruz	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
86f2dddf-286d-4b53-aabe-8edaebe9345b	JULIA KRUSSER ZAMBONATO	juliazambonato	juliazambonato	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
d8541b29-f4fc-42ba-8a3c-f9d640dc8cde	JULIA MENDES SOUZA (JP)	juliasouza	juliasouza	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
4e277573-c19f-4f46-9049-3e6b444c949d	JULIA MOURA PEREIRA	juliamoura	juliamoura	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
13e1855b-3539-453f-8dcd-b8d41b04e189	JULIA SMANIOTTO RITT	juliaritt	juliaritt	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
85e4bc7e-ec38-43c9-a4b4-254285e02f83	JULIANA BRAGA BICCA	julianabicca	julianabicca	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
8fd19862-3be7-4609-9a01-bf0f1c6ca02c	JULIANA COSTA HAERTEL	julianahaertel	julianahaertel	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
f325989c-13ab-4395-92f1-4b984296a7a5	JULIANA CUNHA NUNES DE LIMA	julianalima	julianalima	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
12cc0494-1cb3-4b00-b8e3-6bf117915367	JULIANA DE AFFONSO OLIVEIRA	julianaa	julianaa	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
75989abd-5f12-441f-b93c-16f896834691	JULIANA ISLABAO GOMES ADAMOLI	julianaadamoli	julianaadamoli	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
95276ed2-b1c1-4c50-a710-28f1d16c58ae	JULIANA MACHADO CAVALHEIRO	julianamachado	julianamachado	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
56354448-ba16-44e3-8203-514909050ba5	JULIANA MEDEIROS GONÇALVES	julianamedeiros	julianamedeiros	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
12515cad-8ca4-420f-bc64-3f0fb86f11c7	JULIANA OLIVEIRA DA SILVA	julianasilva	julianasilva	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
8f5938dc-b998-486f-b9b9-6afaaa1a4262	JULIANA OLIVEIRA PORTO	julianaporto	julianaporto	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
221cab12-05c2-4bf6-b56c-e093c6faa792	JULIANA ROCHA SACCO	jurocha	jurocha	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
aa85af5c-b5dc-4694-908b-dc4a69ca4907	JULIANA RODRIGUES BENTO	julianabento	julianabento	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
9d3ebaab-ba9e-4cae-8a66-2cfc066b2a23	JULIANA VOSER DIOGO	julianadiogo	julianadiogo	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
f0204315-fca5-4a84-9bb9-d3bcd41e4636	JULIANE ARGOUT MERENDA	julianemerenda	julianemerenda	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
8c6183ee-e43d-4492-8c25-9d72025121bb	JULIANE FOUCHY SOARES	julianesoares	julianesoares	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
2db4d4c6-b653-4d99-a934-385030c7619e	JULIANE RODRIGUES BUCHWEITZ	julianebuch	julianebuch	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
766a5034-9697-4663-81ba-e302a2801e5d	JULIANO ZANETTI DE LIMA	julianolima	julianolima	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
d2401a9e-3baf-4256-b1ee-c493db872dd1	JULY BATISTA CARVALHO	julycarvalho	julycarvalho	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
844098c4-3584-460c-9cb4-30ffe5c926d8	JUREMA A. MENDES MACHADO	jurema	jurema	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
06420ed0-d144-454a-a102-b06a7722a030	JUSSARA FAGUNDES SOARES	jussarasoares	jussarasoares	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
5df542bb-df8b-4dce-bbd4-104acfd2afd0	JUSSARA HELENA BORGES DE MATOS	jussaramatos	jussaramatos	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
52dc7372-c520-44b0-9245-94e5490c0d9b	JUSSARA VIEIRA SANTOS	jussarasantos	jussarasantos	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
0c006e5d-2a05-43d6-b402-ae967409c247	KACIANE RAFFI RICKES MARQUES	kacianem	kacianem	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
303b016e-0288-4dcd-bb98-00c76d235b1b	KADIJA ORNELLAS	kadija	kadija	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
435898d7-00d8-4f0e-840d-0dc72c98e82f	KAILANE POREPP LEAL	kailaneleal	kailaneleal	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
00db4f63-211f-4e78-8828-0256e1487149	KALIL DA SILVEIRA JUNIOR	kaliljunior	kaliljunior	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
599bb379-46ef-4650-ab3c-226651102461	KAMILLA DIAS GONCALVES	kamillag	kamillag	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
c7d9fafc-99df-4ab7-8bdd-dd217927b85d	KAMYLE BRAGA NICKEL	kamylenickel	kamylenickel	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
6315d0eb-3c5f-4b2d-bdfc-ff5269cb6f7e	KAREN BORGES DE AZEVEDO	karenb	karenb	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
286d87a3-488b-4185-be79-6181366a26ff	KAREN GASS AGUERRE LEAL	karenleal	karenleal	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
7d43afae-509e-4a4b-904f-e9f3a2c21478	KAREN MARIANA LISBOA SOARES	karensoares	karensoares	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
0cf41a69-2beb-4ed1-8049-134bc804526e	KAREN ROSSI DE MIRANDA	karen	karen	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
e0335857-ea91-4237-bdfb-2c496958deb3	KAREN SIAS	karensias	karensias	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
36424752-fece-4943-965c-ea8f3202c1a8	KARINA MARIA DIAS DOS SANTOS	karinasantos	karinasantos	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
173585bd-0098-48e1-bf98-92889b527da8	KARINA NUNES PORTO	karinanp	karinanp	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
97236993-e2ce-4683-af14-219b0e771d98	KARINE BRUNA SOARES SILVA	karinesilva	karinesilva	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
edf1833d-3053-4242-b727-42b58acdbe59	KAROLAINE LEITE CORREIA	karolaineleite	karolaineleite	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
89bb64f2-0549-4a4e-a1c4-6197a911ec0b	KAROLINE A. DOS SANTOS MOREIRA	karolinem	karolinem	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
d41c9a9a-45dd-4050-bfd5-ed1d0eeefaca	KAROLINE SIAS DE AZEVEDO	karolinesias	karolinesias	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
df1c500d-b5f4-4398-976f-875bdea7444b	KASSANA LATORRE SOARES	kassana	kassana	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
d8220940-1779-4081-8b61-1369f11f6115	KATHARINE DA COSTA PEREIRA	katharinecosta	katharinecosta	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
0e3fc047-b74d-440f-8a2a-a103c7632195	KATHLEEN ADRIELLI FERREIRA	kathleen	kathleen	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
2ce825db-1824-4a59-aef2-351b4d10e076	KATIA CILENE OLIEVIRA CAMARGO	katiacamargo	katiacamargo	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
ceb510df-c1b3-4932-9174-73e44863388f	KATIA CILENE ROSA ZIELKE	katiaz	katiaz	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
28005513-51b1-4a6e-ae85-f2a883b1115f	KATIA REGINA FURTADO MORALES	katiamorales	katiamorales	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
8c1904c0-6854-4894-a2c3-e5743f210a42	KATIUSCIA MACHADO DA COSTA	katiusciacosta	katiusciacosta	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
3a44f2a5-dfd5-4974-a136-aed36bb89794	KEILA BASTIANI DEMKE	keilad	keilad	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
704dd64e-b4a3-4a66-80e3-1d78ad53ae4e	KELEN LEMOS NORNBERG	kelenlemos	kelenlemos	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
1dec6b41-2ddd-452d-b93f-ec5c0de6d3ed	KELITA MOTTOZO DA SILVA LINDNE	kelitalindnerke	kelitalindnerke	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
a554cb18-8c4c-4bff-b975-55b5dca65712	KELLEN MISSIO GAI	kellen	kellen	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
2c2bccc4-4b59-485f-8ab4-e14101732884	KELLY BEATRIZ VIEIRA REHERMANN	kellybeatriz	kellybeatriz	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
f6eb67cd-c731-4e32-a1b2-48a005f1a29b	KENIA FERNANDA DUARTE BRITO	keniabrito	keniabrito	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
c44e2ca3-20f0-40b4-9e60-11ad41a88db1	KESSLEY SILVEIRA DA SILVA	kessleysilva	kessleysilva	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
7b952f59-1270-4219-9d62-5dc15e56f2ce	KETLIN DA SILVA BIERHALS	ketlinb	ketlinb	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
da3324c4-fbde-4ed5-a194-8c7d0e714269	KETLIN MACHADO ISLABAO	ketlinislabao	ketlinislabao	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
d9423114-fd91-4f52-a0f0-ebefe4d6c808	KEVIN MAAHS KLEIN	kevinklein	kevinklein	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
749a5a54-56dd-47c1-8b7e-76e95b13bb26	KIELLA DE L. TAVARES DA SILVA	kiella	kiella	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
3dbd6056-062b-4101-8f2c-5fbd184694e9	KIM SANGUINE DE SOUSA	kimsouza	kimsouza	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
73d3a0c3-4971-42b7-9309-8ff2379bd867	KIMBERLLY NAVA FLORES	kimberllyflores	kimberllyflores	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
ace8bb0b-b64b-460f-9be2-aa51a6cd6d71	KLAY EVANS DOS SANTOS ANDERSON	klayevans	klayevans	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
11a02968-c11a-4053-a965-bd64d666b55b	KYLLIAN MUNHOZ DE PAULA	kyllian	kyllian	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
11d0771b-9be8-4aed-ae96-49e07f04f4c9	LAERTE DE MATTOS TELMO	laerte	laerte	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
3cf4e335-de0c-43c9-82b2-c683eebfb962	LAIS DOS ANJOS LOPES	laislopes	laislopes	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
ef253ad7-28d6-4733-a9f0-f31819c3f8d0	LAIS LUDTKE MULLER	laismuller	laismuller	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
90b04696-17d3-430a-ac44-517600824ebc	LAIS MILECH BORGES	laisborges	laisborges	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
3bb84ec8-7ab5-465b-82c7-6f329dcaef7f	LAISA LOPES DOMINGUES	laisalopes	laisalopes	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
59e32b77-0094-4bf9-9bc9-dc1f69932534	LAISE CRISTINE CENTENO XAVIER	laisecristine	laisecristine	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
112a5d27-28f9-4725-b3d1-d7c1b35989fe	LARA FARIAS MONTEIRO	laramonteiro	laramonteiro	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
19118b8f-a888-4c0f-9a72-e868b442bc85	LARA NUBIA INSAURIAGA PIRES	larapires	larapires	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
8f8e2a43-2f9c-4fe1-bdde-37b54b398cae	LARISSA AMARAL SIMON	larissasimon	larissasimon	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
2db6b1f3-9a01-48dd-bb59-1be692cac0f5	LARISSA CARDOSO DA SILVA	larissacardoso	larissacardoso	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
d832684f-ee05-40f2-a940-ba065bcbb495	LARISSA COITINHO LEITE	larissaleite	larissaleite	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
c3907789-7ff4-4937-ae0f-ee17c08c66ac	LARISSA FARIAS	larissafarias	larissafarias	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
98002c39-9c43-4e7c-aa0f-8843baaf13e8	LARISSA KONZGEN TEIXEIRA	larissa	larissa	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
9623d95f-95f1-4253-a7f2-02f5ec91edf8	LAURA BEATRIZ A.  MACHADO	lauramachado	lauramachado	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
7162d60d-82e7-445b-ba8f-7f1304dd3ae6	LAURA DA ROSA AMARAL	lauraamaral	lauraamaral	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
491c2704-d2ac-4783-a523-33e0bfd25bd3	LAURA LUCIELE DA ROSA ARAUJO	lauraaraujo	lauraaraujo	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
140b6248-10d8-4ef2-8a86-8f74d4233680	LAURA ROECHE COSTA	laurarc	laurarc	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
db5eca58-2070-4235-890f-8f1192271f49	LAURA ZAGO MUNHOZ	lauramunhoz	lauramunhoz	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
f42d490c-edea-4ffd-870a-a558b9b94245	LAURALINE LEIVAS TAVARES	lauralineleivas	lauralineleivas	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
9a1739dc-34fb-4270-848c-274d62b3d4d8	LAUREN DE SOUZA RODRIGUES	laurenr	laurenr	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
ad0ead55-46ce-4ffe-9bbb-bb178a3f9d13	LAUREN MERENDA HERTZBERG	lhertzberg	lhertzberg	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
2bf42e4b-b13a-48ca-9329-462b91f298d6	LAZARO HOFFMANN	lazarohoffmann	lazarohoffmann	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
854d43c3-32e5-4d65-826e-624960922118	LEANDRO CALCAGNO REINHARDT	leandror	leandror	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
5b2ca781-e283-4654-af9b-b940ec320858	LEANDRO DE SOUZA PRESTES	leandroprestes	leandroprestes	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
849e86f2-e2d6-4e48-8222-5c6ea2a7d26e	LEANDRO DOS SANTOS AGUILHER	leandroaguilher	leandroaguilher	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
637fa3b3-1653-49e6-9085-2e3d890a2a5e	LEANDRO HASSE	leandrohasse	leandrohasse	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
c4ff8426-c01b-4c76-b414-d7eaa87c3249	LEANDRO JOSE RECKERS	leandro	leandro	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
e1b853c8-95bc-4ed3-bd18-fe5a4fc0aa9e	LEIRIANE PINHEIRO WENNESHEIMER	leiriane	leiriane	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
61c2ccc9-1d7c-4570-a66a-cd560caa9c9f	LEONARDO ANTUNES FUENTES	leonardo	leonardo	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
f349d2e4-9319-4e85-b62e-42d45f7a9700	LEONARDO MORAIS WELTER	leonardowelter	leonardowelter	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
0ff84476-3478-4aad-9adb-cbc753d1363c	LEONARDO SOUZA FERNANDES	lfernandes	lfernandes	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
80949658-f353-4ca2-87b2-c63d12fb11ca	LESLIE ROSA CAVADA	leslie	leslie	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
eb0a4d5c-66ec-4cbb-97fc-95fe6fe572a9	LETICIA  SANTOS DE MELLO	leticiamello	leticiamello	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
59597b72-4582-474b-91ea-0fa839513ceb	LETICIA ALVES GONCALVES	leticiag	leticiag	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
0f03ca1f-74c1-4db9-99e5-d1f005209e2b	LETICIA BITTENCOURT MACHADO	leticiamachado	leticiamachado	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
fc93a514-2fd3-4c53-ab1e-fed45b28f65a	LETICIA CARDOSO ALVES	leticiaalves	leticiaalves	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
d4391b15-de6b-4699-a08a-66cab360971e	LETICIA CHAVES GONCALVES	leticiachaves	leticiachaves	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
da74778f-f06b-45a4-96dc-165dcd7283fa	LETICIA D.SOUZA VASCONCELLOS	leticiavasconce	leticiavasconce	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
4bac0816-dcd6-4786-bf71-c7619b56e316	LETICIA DA SILVA BARBOSA	leticiabarbosa	leticiabarbosa	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
88f42782-9ce4-4819-8e3a-43c5aa34a894	LETICIA DA SILVA OLIVEIRA	leticiaoliveira	leticiaoliveira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
efbc73b3-34c5-4a1a-8bad-6d0e21679fbb	LETICIA FONSECA ALLEND	leticiaallend	leticiaallend	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
eb491ae5-66a5-4128-81df-e31bdae436a0	LETICIA GONZALES LUDWIG	leticialudwig	leticialudwig	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
42bb4b62-acbe-4791-b8d0-3ff42cbcc359	LETICIA MARTINS CONSTANTINO	leticiamc	leticiamc	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
d1e1181b-5b24-4181-8353-3dce353e6690	LETICIA NITSCHE DE SOUZA	leticiasouza	leticiasouza	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
c1301eb6-0435-41d9-8347-944014eab9b5	LETICIA PEREIRA MARIA	leticiamaria	leticiamaria	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
3f645673-a801-4c6e-827c-b994edee3893	LETICIA SILVA DOS SANTOS	leticiads	leticiads	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
bba3f1d7-4a17-4b5a-a588-afad36cd1155	LETICIA VELLEDA RIBEIRO	leticiar	leticiar	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
3f29b7e1-03f5-4df4-88a6-2e76f917d92f	LEYENE OERTEL BURGERT	leyeneburgert	leyeneburgert	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
907e1677-e068-4ff2-affc-4ea2ada760bb	LIA REGINA DA SILVA PEREIRA	liapereira	liapereira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
c65ed494-26f3-4d6b-b77f-a3bcabc2cefc	LIANA FARIAS DE OLIVEIRA	lianafarias	lianafarias	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b6146261-c51f-4d99-b378-c7b56611a96a	LIANDRA VIGIL LEIVAS	liandrav	liandrav	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
d614c1f0-3f98-4efb-9fb6-3500a693cc98	LIANE LEDORINA MOTA	lianemota	lianemota	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
1902bd64-e138-4b3e-9536-cd4db087b875	LIDIAMARA RODRIGUES CORREA	lidia	lidia	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
07b3c3e7-0e8a-409f-9da3-bcc657cbbc36	LIDIANE DE AVILA BORGES	lidianeborges	lidianeborges	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
7854cf5c-ad93-4b37-8b71-216ef1be1369	LIDIANE KURTZ SOARES	lidianesoares	lidianesoares	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
ab4252bc-d177-4e37-9eb1-1a2b4824a62d	LIDIANE MARZOCHI KONZGEN	lidianekonzgen	lidianekonzgen	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
9d419340-00ca-4093-89b2-973bf853bab5	LIDIANE OLIVEIRA DA CUNHA	lidianecunha	lidianecunha	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b9e107da-5c5c-40e4-ac1d-8505c4dc1b57	LIDIANE QUINTANA CABANA	lidianecabana	lidianecabana	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
a89ff09d-9631-4cdf-ba4b-70601b065a59	LIDIANE ZAFALON JAEKEL	lidianejaekel	lidianejaekel	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
e4954360-1d59-47f2-a701-19116f69dc23	LILIAN BETANIA O. MARQUES	lilianmarques	lilianmarques	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
2c936b7b-65cc-4470-8d31-56a9c409b844	LILIANE MITIE YAMASAKI	lilianeyamasaki	lilianeyamasaki	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
6c304d46-cb8f-4c05-8012-1794e98482bc	LILIANE SOUZA DOMINGUEZ	lilianesd	lilianesd	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
0eb321ea-15fb-4218-b329-3bc0cf4b0b7d	LIRIO LUIZ BAGGIO JUNIOR	lirio	lirio	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
3d961267-6e3e-484e-bcd1-ad95c872ba94	LISIANE DE OLIVEIRA DOS SANTOS	lisisantos	lisisantos	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
f4651d61-7b15-4a43-92d4-12232f3e01a2	LISIANE PIAZZA LUZA	lisianeluza	lisianeluza	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
a390f0e9-7ab3-4c38-821a-664c544ad6c2	LISIANE ROSA LINHARES	lisianelinahres	lisianelinahres	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
eca47c91-a233-4b13-ab52-8415847b9659	LISIANE SCHILLER DE SOUZA	lisianesouza	lisianesouza	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
f4c2973d-e527-44c9-aa02-8aef05eb2c11	LISIANE VITORIA DA ROSA	lisianerosa	lisianerosa	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
3db12131-2be4-4c6e-8fcd-44a734511afe	LIVIA ANIZ VIEIRA	liviav	liviav	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
a92f6720-eddd-4b1b-b8e4-b4cc0dc41a37	LIVIA SILVA DA SILVEIRA	liviasilveira	liviasilveira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
98bfb626-e21b-4679-9ca2-b7a32f92c089	LIZANDRA SILVA DA VARA	lizandravara	lizandravara	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
81999e6b-3b36-45fa-bff8-b814b4049d11	LIZIANE ROCHA LIMA	lizianelima	lizianelima	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
31154f3b-53a0-4400-a790-f3fdc042a895	LOECI SCHNEIDER	loeci	loeci	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
3e02e7ec-eb1d-4a4b-ac76-6fb69092eb81	LOHAN MONTEIRO	lohan	lohan	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
04af2f40-3d5f-4e49-9675-433ca1e386aa	LORENA DE LIMA OPPELT	lorenaoppelt	lorenaoppelt	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
4ca3f6f0-4431-4398-9a96-c3fb33805858	LORENZO CENTENO SCHERER	lorenzoscherer	lorenzoscherer	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
bb928203-4d1b-4495-8695-730f67b2d68a	LORRANA BORBA DUARTE	lorranaduarte	lorranaduarte	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
a32862aa-92ce-4f4d-bfc1-3658b8aa4f2c	LORRANA VARGAS DA SILVA	lorranasilva	lorranasilva	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
2fa41b7f-5434-4f0c-9ed5-b7e2c199fe5b	LOTHAR SCHMECHEL DOBKE	lothar	lothar	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
20973c93-71cd-4693-9c90-f1e29df1fc32	LOURENCO PEREIRA MAAGH	lourenço	lourenço	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
aa3276e9-0e34-4752-9165-648a111cc2e8	LUANA DA SILVA SIGALES	luanasigales	luanasigales	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
a7213c33-efeb-4fd0-b564-1186143adb2a	LUANA KROLOW GOMES	luanagomes	luanagomes	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
5aee6e53-9eeb-4465-a748-d31d919d1377	LUANA LOPES RODRIGUES	luanarodrigues	luanarodrigues	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
098cb865-1809-4750-8436-7fd1c51aa807	LUANA SILVA DA SILVA	luanasilva	luanasilva	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
8dee2658-fa87-45fd-9aa0-fd8b3e82875a	LUARA GULARTE L PIRIZ TEIXEIRA	luarateixeira	luarateixeira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
a7e39ff0-7e91-4b7c-b8d8-6be54d7c2408	LUBIA REGINA SOARES DOS SANTOS	lubia	lubia	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
ac273d9a-78c1-4d57-8570-3a1341c4d177	LUCAS CUNHA SHWANTZ (JV)	lucashwantz	lucashwantz	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
9e63470a-18ea-4da8-839f-281ccd10afe9	LUCAS DA SILVA DE CAMPOS	lucascampos	lucascampos	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
bce408b5-ff16-439f-acf6-3a28a0da286d	LUCAS DA SILVA DELLALIBERA	lucasd	lucasd	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
0c61f846-359b-49ee-822e-f5b894df296e	LUCAS LESSA BANDEIRA	lucasbandeira	lucasbandeira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
5a9484fe-5896-4271-9735-c893dc197c9f	LUCAS RABELLO AMARAL	lucasamaral	lucasamaral	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
06cf9d2c-9068-4d2f-8d5d-08b59a06be28	LUCAS SCHUCH VIEIRA	lucasvieira	lucasvieira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
34986914-9487-4a61-99bf-557b233e1e3e	LUCAS TEIXEIRA HAX	lucashax	lucashax	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
4765cfc3-0185-45de-abf4-042c7357059f	LUCAS VASCONCELOS L. MOREIRA	lucasmoreira	lucasmoreira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
71358477-9a1c-4607-86f0-61c75ee92dd6	LUCIA DA F. DE AVILA	luciaavila	luciaavila	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
a261713a-9b03-4aa5-84eb-6ffed269e6ea	LUCIA ELAINE SILVA	luciac	luciac	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
9242cf3e-3e57-49ec-b3b9-34893491795b	LUCIA HELENA DUPUY PATELLA	luciapatella	luciapatella	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
e9fdfe1e-db23-41af-9588-b817cdcbde27	LUCIA MARIA D.S. GOETZKE RIBAS	luciaribas	luciaribas	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
6e12b728-0ab8-4607-b553-7becc23dba6d	LUCIA PREHL DA FONSECA	luciafonseca	luciafonseca	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
80f65254-20a3-438c-b055-8dbb4ee2d847	LUCIANA BEATRIZ LIMA DE SOUZA	luciana	luciana	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
2af377dd-d253-4b24-8d52-698f1e2f78b4	LUCIANA CORREA DE M. DA CUNHA	lmoraes	lmoraes	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
14c785ff-6457-415f-b285-edf0c10680fa	LUCIANA DA SILVA CARDOSO	lucianacardoso	lucianacardoso	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
046bcb43-49b7-40d2-8a8f-93c8f72b8769	LUCIANA DE OLIVEIRA VIEIRA	lucianav	lucianav	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
9c8c663c-3882-41d0-86ca-67fe7084307d	LUCIANA F. BECKER BITENCOURT	lucianabecker	lucianabecker	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
c8e4cf8d-07a4-4f47-ab70-16e89eb6a8bc	LUCIANA GUIMARAES RIBES	lucianaribes	lucianaribes	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
45c734c1-b4ea-4653-8fc8-8c0b004ad21f	LUCIANA GULART DA SILVA	lucianasilva	lucianasilva	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
68c029b9-0653-4456-97c2-8667529d460d	LUCIANA HACKBART DOHNERT	lucianadohnert	lucianadohnert	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
9f66e109-d963-498b-b428-8c79ae1947e5	LUCIANA MACHADO DOS SANTOS	lucianamachado	lucianamachado	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
ef4154ca-11b4-49f1-97d9-7de05c6b0f52	LUCIANA ROTA SENA	lucianasena	lucianasena	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
facd4dff-6880-4cd7-bcd9-6483eacad0b6	LUCIANA VIANA NOGUES	luciananogues	luciananogues	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
355ce6a5-1201-49af-a8a4-f1b6944a2b7d	LUCIANDRA OLIVEIRA DE OLIVEIRA	luciandraoliv	luciandraoliv	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
34998dfd-cdbf-4cdc-94c7-54a7bf48bad2	LUCIANE A. DE ALENCAR COSTA	lucianecosta	lucianecosta	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
9d57a868-330a-4026-9355-d23428e9be96	LUCIANI RICKES PADILHA	lucianipadilha	lucianipadilha	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
6fef8cef-c770-4925-acbb-1d6a14d6517a	LUCIANO NIEMEYER GOMES	gomes	gomes	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
75c6a189-8cd7-4ed7-bce1-1878b3c3e2d3	LUCIANO VIEIRA MORALES	lucianomorales	lucianomorales	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
17df7042-7183-4ca7-812b-6ccb67deb5da	LUCIELLY PAES MIGUES RODRIGUES	luciellymigues	luciellymigues	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
2c7b9fbd-542e-443f-8400-731ec2f2e459	LUIS ANTONIO ROSA JURGINA	luisjurgina	luisjurgina	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
db888f20-8033-44c0-977b-631897dbd5a4	LUIS GABRIEL C. DA SILVA (JP)	luissilva	luissilva	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b31e6dcc-2bea-4649-9d1a-eb1b223efd17	LUIS GUSTAVO CROCHEMORE D.S	luiscrochemore	luiscrochemore	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
ef278a8c-71ee-4234-ad84-7501b7238538	LUIS OLIMPIO DIAS JORDAO	olimpio	olimpio	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
883bb747-04e0-4341-ad58-b88b3c1ea3bc	LUISA LEMOS BIERHALZ	luisab	luisab	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
48ef0012-d3d1-4d64-9d33-00edb92fbbc3	LUISA PEREIRA SCHROEDER	luisaschroeder	luisaschroeder	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b15018a1-0a26-471e-b124-01823116c6d1	LUISA SILVEIRA BIRCK	luisabirck	luisabirck	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
9619184a-370e-4ddd-a4fc-ca394366b704	LUISE DE LIMA SOARES	luisesoares	luisesoares	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
06fd6b05-b088-4ac4-80c2-dee69ed8ae01	LUISIANE	luisiane	luisiane	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
2ad62cb5-f6a8-4250-b8be-9fc159e38312	LUIZ ALBERTO DOMINGUES MATTE	luizmatte	luizmatte	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
6d1ce3db-64a3-48d1-8a00-ea8d3893292a	LUIZ ANTONIO DE LIMA LEAL	luizl	luizl	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
5783d577-5c4e-482d-a66f-546dfa1433f5	LUIZ HENRIQUE LIMA	henriquec	henriquec	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
c618f532-4cc5-409a-bc90-e4e5312d6b6d	LUIZ HENRIQUE MISSIO	luizmissio	luizmissio	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
34ec85d6-d593-47a3-a8b3-3d1cbe589fdc	LUIZ JUNIOR	luizjunior	luizjunior	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
1d2e3f30-56ad-4793-b1b8-715cab0fd76d	LUIZ MACLUF JUNIOR	macluf	macluf	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
da97921d-e963-47b4-aeac-8566220cea58	LUIZ RENCK REIS	luizreis	luizreis	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b09a9a52-6565-4a7d-b19d-901ad93a3eb8	LUIZ ROBERTO HABEYCHE RUSCHEL	lrr	lrr	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
0ac5a7bf-dc82-49ec-9ab4-25d68316689a	LUIZA ACOSTA	luizaa	luizaa	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
549301a3-0618-4648-ab79-00b33337fb81	LUIZA DA SILVA SEDREZ	luizasedrez	luizasedrez	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
22f5c2fa-e658-4437-a2f9-df64c812e27f	LUIZA DAMASCENO	luizadamasceno	luizadamasceno	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
97ee97f5-2823-4443-b633-a9ddc6cd8829	LUIZA DUARTE	luizaduarte	luizaduarte	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
d1b8ac0a-d7fb-4cef-a234-a629cd9b5fde	LUIZA FERRER DA CUNHA	luizaferrer	luizaferrer	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
6a4800c3-e3fa-4391-89da-35555bf907e9	LUIZA MAINARDI RIBAS	luizaribas	luizaribas	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
6939740a-1a01-41f4-a8ff-0e1e2b5ded70	LUIZA MARQUES DE ARAUJO	luizaaraujo	luizaaraujo	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
40ceb973-f905-4328-9d4e-65021467ebd4	LUIZA SILVA GONCALVES	luizagoncalves	luizagoncalves	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b9d5d003-e8a8-4938-a22d-023a5fd53076	LUKAS MOTTA BORCHE	lukasborche	lukasborche	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
e864186b-7910-4ad6-b985-860e13842463	LUSSANA TAVARES MENESES	lussanameneses	lussanameneses	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
6705f24f-8ac7-4b4d-a515-5dd2c0c9306e	MABEL TAVARES BARUM	mabelbarum	mabelbarum	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
1b80ba5c-f163-42f4-9a57-dcd46dca400c	MADALENA ADAMI GOTARDO	madalena	madalena	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
10b76f52-ca42-4206-8b87-d59ad257188f	MAE GILL DE MELLO	mae	mae	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
e58318f3-65da-49dd-b056-758e04159d60	MAIANE DOS PASSOS TEIXEIRA	maiane	maiane	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
069ec005-91e2-46d4-bea6-2db96467c5c8	MAIARA ALEXANDRA G. NUNES	maiaranunes	maiaranunes	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
c5697ad5-c629-4f57-84e7-6be7e843427a	MAIARA DA SILVA RIBEIRO	maiararibeiro	maiararibeiro	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
5b2ed87b-5b42-4487-8a53-aaa3f5c97e25	MAIARA RIBEIRO DA ROSA	maiara	maiara	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
3e03a171-6fcf-4459-a470-12c0a91999dc	MAICON DA SILVA SCHAEFFER	maicon	maicon	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
6721107a-4048-446d-9510-94dfb6e8a0c6	MAICON LUIS GONCALVES AMARO	maiconamaro	maiconamaro	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
7e0ffbb0-0d1c-42eb-86e8-33646b072077	MAIKELLE FONSECA ANSELMO	maikelleanselmo	maikelleanselmo	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
4dfda639-de1e-4319-a166-94a672493273	MAIRA DA SILVA KLEMAN	mairakleman	mairakleman	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
6b821c50-793e-4649-aca9-f93d72d50344	MAIRA DOS ANJOS PORTO	mairaporto	mairaporto	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
3655a409-169c-4557-8bd0-7ac3a042acc1	MAIRA FERNANDES LATORRES	mairalatorres	mairalatorres	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
633d7a17-c956-4676-a7fd-7d684b19fdfb	MAIRA SOUSA E SILVA	mairasilva	mairasilva	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
a9710c4e-e639-4a3a-8f0d-76fdbd4c9498	MAISA MENDES LIMA	maisalima	maisalima	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
8d1ba65b-2eb7-4de6-8515-b72afa7af67a	MANOELA MORAES AIRES	manoelaaires	manoelaaires	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
73bce26b-5e74-4173-b3da-1e647b79c568	MANUEL LUIZ ROMERO QUINTANILHA	mquintanilha	mquintanilha	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
084262cc-2316-458e-9ade-dad8dde1a123	MANUELA JACOBSEN FOUCHY	manuelafouchy	manuelafouchy	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
2121a201-1ba9-46cb-81ec-b8b5f0a719c0	MANUELA XAVIER DOS SANTOS (JP)	manuelasantos	manuelasantos	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
8b4361e7-2879-4dc8-9d95-69dedf2ac5d3	MANUELLA DIAS GREQUE	manuelagreque	manuelagreque	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
523bab30-7a84-46cb-b6c3-851aeca1bfe0	MARA BEATRIZ ROCHA BRUM	marabrum	marabrum	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
dc660e3d-28a0-4e96-a962-cc89b5d5961b	MARA DO CARMO PAIVA DA CRUZ	mara	mara	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
4e45c660-450f-4d8b-9b95-2f97377467b5	MARA ELENA FAGUNDES CORREA	maracorrea	maracorrea	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
97317436-29aa-49c9-a805-3b4b83eb5593	MARA ELENA FAGUNDES CORREA	marafagundes	marafagundes	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
90fd0c8d-83d9-4acd-b4dc-8fd3d6a50e1d	MARA ELIANE BORGES MEIRELES	marameireles	marameireles	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
8057a07e-5ad6-47bf-9dd7-279757a76f5d	MARCEL CRUZ ARGOUD	marcel	marcel	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
4886f52f-0aa1-4f06-9173-71211c44a386	MARCELA DOS SANTOS DA SILVA	marcela	marcela	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
5f299c6e-ed97-4847-abf9-e97345c15a47	MARCELA RIBES	marcelaribes	marcelaribes	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
7e839b5b-fe1c-4e45-aa5e-b913c9cdc923	MARCELLE DUTRA DA SILVEIRA	marcelle	marcelle	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
4b0327a3-4e64-42b0-950f-0649c176bc52	MARCELO BOLDT DOS SANTOS	marcelosantos	marcelosantos	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
49518346-eb3a-4e40-866b-5497425d9a25	MARCELO DE A. CABALLERO	caballero	caballero	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
f19d3255-1cda-4129-b9cd-fdb0f4a54167	MARCELO DE SOUZA CUNHA	marcelocunha	marcelocunha	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
30e29509-7c1e-403e-a9dd-876de3d75b55	MARCELO LEITZKE MARTINS	marcelomartins	marcelomartins	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
ec61f9b8-ade7-48b7-a89e-e32be00bfec2	MARCELO OLIVEIRA DE MENEZES	marcelomenezes	marcelomenezes	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
6bacef77-adaf-487c-907d-7b943f9e0d1c	MARCELO PASSOS DA ROCHA	mrocha	mrocha	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b0083571-fbe6-446c-a19c-7b5668caab92	MARCIA ADRIANI RAMM BORGES	marcia	marcia	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
98f5ebe5-cc46-45c3-a0f9-82fd4c4c72d6	MARCIA BEATRIZ DE C. QUEVEDO	marciaquevedo	marciaquevedo	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
1ae746cd-89b4-4c98-bd0a-8b515c2f9758	MARCIA BIANCA BRIAO PORTO	marciaporto	marciaporto	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
aa77f4a0-c9b8-49e6-9172-156db8cb9678	MARCIA DE B. SCHOLLET MOREIRA	marciamoreira	marciamoreira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
51f12da5-0b6f-4a8a-9189-ec57837f98fc	MARCIA FERREIRA	marciaferreira	marciaferreira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
cd7c6452-8649-4939-a4e2-4d2ab93cb296	MARCIA HELENA DOS S. DA ROSA	marcia.rosa	marcia.rosa	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
3ee60ba9-fef3-4b87-9440-b1fbff462a6c	MARCIA LIANE GOETZKE CALCADA	marciacalcada	marciacalcada	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
a92159d4-744d-4777-921e-42c3619d4fad	MARCIA P. ALMEIDA TREPTOW	marciatreptow	marciatreptow	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
37cb6dcd-37ce-44f7-bfbe-b111f3ebe32e	MARCIA R. PEIXOTO GONCALVES	marciagoncalves	marciagoncalves	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
281e9898-7ed9-47f4-aad3-21926ede690a	MARCIA REINHARDT DE SOUZA	marciasouza	marciasouza	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
a5898120-b0a4-45ec-a013-7522153ef4f5	MARCIA RODRIGUES DA SILVA	marciasilva	marciasilva	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
18d1bfbc-d091-42b4-adb9-0d4abfafbed9	MARCIA SCHAFER DE BARROS	marciabarros	marciabarros	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
a59f0062-a662-4c26-aa78-f608017533fe	MARCIELE TEIXEIRA DE BARROS	marcielebarros	marcielebarros	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
ba2eacbb-9602-4401-8684-61c39a3e84d1	MARCILENE CARVALHO OLIVEIRA	oliveira	oliveira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
3ee4d234-698b-44e2-b03e-afef070ac196	MARCO ANTONIO LIMA DA CRUZ	marcocruz	marcocruz	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
d97830a9-eb7a-4993-be2d-a61993b24551	MARCO ANTONIO SANTOS DA CUNHA	marco	marco	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
d09fe624-16e6-4032-9f6c-24106fecea02	MARCO ANTONIO SILVEIRA FUNCHAL	funchal	funchal	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
a88054de-1ba6-4ed2-9597-f90dbbea4926	MARCO AURELIO PORTELA	marcoportela	marcoportela	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
88cef536-d8ae-4501-bf74-0044aafc1cf1	MARCOS EDUARDO A. SCHENATTO	marcosschenatto	marcosschenatto	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
18a443dd-cf8f-4abe-aa70-e33e411ffe5f	MARCOS GEBER ANDREAZZA	mandreazza	mandreazza	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
e28a433a-9539-46b8-9ed6-0fde03d7100a	MARCOS MOREIRA PEREIRA	marcospereira	marcospereira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b561eda3-992f-41c8-8d7d-2aac4666f508	MARCOS ROBERTO MARTINS MADEIRA	marcosmadeira	marcosmadeira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
1d68fe86-70f9-4c68-b030-565fbba99a1b	MARCOS ROGERIO BRAGA SILVEIRA	marcossilveira	marcossilveira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
8c00af01-acf1-4c48-a0ae-663bbcb4dcc6	MARGARETE BICCA LEMOS	margarete	margarete	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
69ca1cff-69b7-4d94-9449-eaffdcdb7c1b	MARGARETH NORENBERG	margarethn	margarethn	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
a2a802a8-0dba-4ad9-b67a-5eabfc7d25df	MARI HELEN CASTANHEIRA ROCHA	marirocha	marirocha	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b6b225f0-2e75-46f0-882d-d4415b8e2653	MARIA ALICE VAHL NEITZKE	marianeitzke	marianeitzke	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
250359e6-1efc-404d-92b6-e20c4b68cf5f	MARIA AMALIA SAAVEDRA	mariasaavedra	mariasaavedra	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
d578b650-4291-4ef2-aedc-4953d143d54c	MARIA ANDREIA GARCIA DE BARROS	mariabarros	mariabarros	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
96ffd260-a888-422d-9a96-f9586659f236	MARIA CAROLINA C. DA SILVA	mariacarolina	mariacarolina	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
25e69b4b-850c-4b10-9414-2076a13ce49e	MARIA CRISTINA MOREIRA BORGES	mariab	mariab	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
8ab13cc5-44d4-492f-a911-b97dcde0abf2	MARIA CRISTINA P. VELOSO	mariaveloso	mariaveloso	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
8ee3f064-06b3-42f6-9a16-60ac6973c880	MARIA CRISTINA V. GREGORIO	mariagregorio	mariagregorio	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
8090ebfd-10e6-4d36-b4f3-e113200d348b	MARIA DE FATIMA F. RODRIGUES	fatimae	fatimae	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
62589790-82bf-4863-b931-fa49d379da68	MARIA EDUARDA ALMEIDA DIAS	mariadias	mariadias	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
22402c88-939b-4455-9db5-86610e20ba4d	MARIA EDUARDA DO AMARAL AMARAL	mariaamaral	mariaamaral	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
960da4b9-d4df-4ddb-aae5-424e8bff1d1d	MARIA ENILDA CRIZEL DA CUNHA	enilda	enilda	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
97a1c017-95c6-4910-8d96-7498e9ca9118	MARIA FERNANDA DORREGO ANTUNES	mariaantunes	mariaantunes	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
a4da48b3-2e95-4612-8f51-7210dced0ecf	MARIA ISABEL MEDEIROS TERRES	mterres	mterres	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
f7fcf496-3b61-43ff-a959-69372b6a82b9	MARIA LAURA LEAL DONINI	mariadonini	mariadonini	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
e374577f-4ff9-400e-8cf4-36f3e980902c	MARIA ROSELIA PERES BORGES	mariaborges	mariaborges	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
4847c8d4-eae5-4833-ada3-772472826d68	MARIA SIRLEI OTTO	mariaotto	mariaotto	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
f843c548-7a12-4130-8727-96d34f3815af	MARIA SOLANGE CUNHA MADEIRA	mariamadeira	mariamadeira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
421fc851-2350-4ab0-ad47-aaf9d1c307f4	MARIA SOUSA E SILVA	mariasilva	mariasilva	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
623f42d2-976c-4d4c-8311-ff0ead9e7da9	MARIA STORCH KONMLING	marias	marias	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
9fbfe513-fa1b-41f5-8c64-88bb80c58816	MARIANA CARVALHO DIAS CAMILLO	marianacamillo	marianacamillo	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
e503e5dc-c25c-48fc-ac36-454b5ec834a7	MARIANA DE VARGAS PIRES	marianapires	marianapires	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
c8423b05-1ea5-46ff-9fdd-893ac30f8939	MARIANA FERREIRA B.F RODRIGUES	marianaferreira	marianaferreira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
ff7dc28b-2d4f-4175-a8b2-9d7d788cb726	MARIANA KOPP WACHHOLZ	marianawachholz	marianawachholz	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
46a8ec2e-ba91-4d2e-9b06-905bab2ca27f	MARIANA M. NOGUES CARVALHO	marianac	marianac	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
aa2fb450-85d5-4c8f-b532-b6be8a2f87cf	MARIANA WEIDENMULLER ROSSO	marianarosso	marianarosso	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
f62ef933-8790-43dd-85b3-4e15b9580cbf	MARIANA WINKEL NASCIMENTO	marianawinkel	marianawinkel	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
1432dc59-cb5d-4277-bb53-1ec9b3f6b9d7	MARIBEL R. DIAS DE OLIVEIRA	maribeldias	maribeldias	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
57a779b1-aec4-4904-827e-1a8ffb3c6a3d	MARIELI OLIVEIRA JURGINA	marielijurgina	marielijurgina	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
bed60622-e0f7-414d-aa28-832a236f6b85	MARILAINE MARTINS SIERROVERST	marilaine	marilaine	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b81e1262-7401-464c-821a-ff21e4f49586	MARILENE PEREIRA ESPERANCA	marilene	marilene	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
3c928864-57d2-491f-8b33-f36642a2f8d1	MARÍLIA AMARAL PEIXOTO DA SILV	mariliasilveira	mariliasilveira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
2502f866-2aa5-4719-bc35-9856716c59c0	MARILIA GABRIELA GARCIA SAIS	mariliasais	mariliasais	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
fd3051f5-79df-4e38-8077-cf8b21026329	MARILIA LAGRANHA TRAMUNT	mariliat	mariliat	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
8da29637-6478-4aa6-9d20-f176661378df	MARINA DA SILVA MELGARES	marinamelgares	marinamelgares	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
4b6004e5-9915-484d-a7a6-85cf546a671e	MARINA DE MOURA UMPIERRE	marinaumpierre	marinaumpierre	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
0ad3adcd-72e1-4db5-9ae4-95145020286d	MARINA LAGO LENGERT	marinalengert	marinalengert	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
bdf8a733-8684-4102-a23e-0d6514da613e	MARINA MINOTTO	marinaminotto	marinaminotto	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
d8d4b474-9096-42b9-951d-2c327b7f1878	MARINA PIRES TAVARES	marinatavares	marinatavares	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
090b991a-f9ab-451d-a745-c434f9edeeac	MARINA SOUZA SCHOLANT	marinascholant	marinascholant	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
8c1cd695-db42-4238-b233-d0e458d3433e	MARIO ROBERTO DA S. PINTO	mariopinto	mariopinto	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
9ac84f0f-9986-4867-b41c-fc8ac897f5b8	MARISTELA GARCIA	maristela	maristela	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
70cdc626-a960-480d-89da-9e03a136cba8	MARISTELA K. ZEHTMEIYER BONOW	maristelabonow	maristelabonow	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
ef7f927f-65a7-4ffc-9629-be6e8e63b8ec	MARITES MARTINS	marites	marites	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
15845ff9-518b-403a-bad1-8c7cc88f0200	MARITZA FABIANE D.S MUNCHOW	maritza	maritza	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b5e491e3-867a-4605-be29-3f142472637d	MARIZA RODRIGUES GAYER	marizagayer	marizagayer	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
264daf54-906b-46b3-8c56-d3867b71dc78	MARIZELE ROCHA MUNHOZ	marizelemunhoz	marizelemunhoz	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
792c272e-3947-4429-b2d4-b1c810900ad0	MARLEI DA ROSA BITENCOURT	marleib	marleib	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
1a2411f9-cac4-4ffa-a443-ac7942e5ef33	MARLENE SIAS DA SILVA	marlenesilva	marlenesilva	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
7fbcf80c-314a-466e-940a-89a22106ce49	MARLON CUNHA DE LIMA	marlonlima	marlonlima	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
4dcc155f-ac6a-4b6f-a0ed-787c0dd394e8	MARTINA MULLING PRIETSCH	martinaprietsch	martinaprietsch	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
77c6e189-76b4-42c1-9540-fa0467f01ffc	MATEUS DA SILVA UTIDA	mateusutida	mateusutida	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
bce7b5f7-935d-436f-ad68-d3cb5018d9a1	MATEUS GERMANO S. TESSEMER	mtessemer	mtessemer	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
dffc3391-9175-495c-af96-ac331f54316c	MATHEUS CZECKOSCKI DOS SANTOS	matheussantos	matheussantos	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
42bd596d-1ec3-4e3f-b96e-b1eb38999750	MATHEUS DE SOUZA ZIMMER	matheuszimmer	matheuszimmer	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
6f112244-9459-40c2-855f-dae24b0bfe9e	MATHEUS DUTRA CARVALHO	matheuscarvalho	matheuscarvalho	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
1d8ee355-d689-4c4d-98c7-b234001b26fa	MATHEUS HERMES LEAL	matheusleal	matheusleal	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b5c8ddf0-8490-4b65-94be-b48a26b81055	MATHEUS LIEDENS	matheusl	matheusl	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
fb945778-e325-401b-82d1-76a8a647e6df	MATHEUS MARTINS DAMASCENO	matheusd	matheusd	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b4f8b363-b666-4e37-853c-774c20d4afed	MATHEUS PRESTES BAPTISTA	matheusbaptista	matheusbaptista	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
ad5a988c-5460-49d8-8fcc-c3bdb59105fe	MATHEUS SCHEID DA SILVA	matheussilva	matheussilva	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
78b05d3e-f2ba-467d-9c21-59d72e7e24a0	MAUREN ORRANA WENZKE MORAES	maurenw	maurenw	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
18a6173f-3277-48ef-a8a9-774a521aebc9	MAURICIO ALBERTO G. JUNIOR	mauriciojr	mauriciojr	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b38d98e9-79cb-4dbe-9c39-16fbf287c590	MAURICIO ALBERTO GOLDBAUM	goldbaum	goldbaum	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
817fc690-0323-4ec1-98b8-182408a4c58c	MAURICIO BORGES HENRIQUES	mhenriques	mhenriques	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
8fb10e15-e6c2-4891-a8dd-85e939cdfbae	MAURICIO DE AGUIAR ANDRADE	mandrade	mandrade	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b6f396b8-a4b8-41a6-9f7b-8c63eb5183b4	MAURICIO DIAS DE LIMA	mauriciolima	mauriciolima	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
655dca58-c6ae-4191-b32c-4996650ad47c	MAURICIO DUTRA BARBOZA	mauricio	mauricio	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
1d7d5eba-3ca1-443c-9bce-f5fcc3381d99	MAURICIO TATSCH X. CARVALHO	mauricioc	mauricioc	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
5f6b2da0-7b3c-4d94-8b50-3695719ed414	MAURO DE OLIVEIRA LEITZKE	mauroleitzke	mauroleitzke	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
2674238f-8b7e-4a19-a94a-493931a0b19b	MAURO LUIS RIBEIRO DA SILVA	maurosilva	maurosilva	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
2f843c85-23ec-4458-b0d8-dbfcb9fd2521	MAYARA ESTEFANNY DANIEL CANUTO	mayarac	mayarac	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
e4c32d59-fca1-454e-9b43-0afd1d2f5c75	MEDICO TESTE TI	medicoti	medicoti	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
849d6765-8e1c-43f2-89ac-1f3b631a8101	MELANIE SILVEIRA COUTO	melaniecouto	melaniecouto	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
7110cc39-13f7-40f6-bc62-5d0d5248dd0c	MELL DA SILVA DE MATTOS	mellmattos	mellmattos	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
3f5f936d-ca58-4b31-bf15-3a07a4326b47	MICAELA DIAS BRUM	micaelabrum	micaelabrum	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
e45a5739-ac6c-445e-b496-73981fd3b6dd	MICHAEL FERREIRA LINHARES	michaellinhares	michaellinhares	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
ac7c93d0-d757-4c3c-aa77-e789b59fc06d	MICHEL GEORGES DOS S. EL HALAL	michelhalal	michelhalal	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
cd938518-edcf-4d95-8180-3cfd0a58af72	MICHELE ARAUJO DE SOUZA NEUMAN	micheleneuman	micheleneuman	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
0a353262-577c-4a24-9354-fad17b135f57	MICHELE PRIEBE NEITZKE	micheleneitzke	micheleneitzke	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
3b6852b1-6d64-4d91-9d77-ba96a153569f	MICHELE QUINTANA D.S CAMARGO	michelecamargo	michelecamargo	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
68ae1d97-0a26-4fc2-9e39-73642f935fac	MICHELE SIAS VEIGA	micheleveiga	micheleveiga	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
00c5b84e-cefd-40e9-bcdb-14cb5e3bdade	MICHELE SILVA RAMIRES	micheleramires	micheleramires	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
4188227a-dd07-4d31-ae2b-cc72a0a66bde	MICHELLE BARBOSA CALDEIRA BRAA	michelle	michelle	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
3a1680b2-5f0c-45c3-b1a8-9ef706e470c2	MICHELLE MILANI ORTIZ	micheleortiz	micheleortiz	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
9a9e399c-a444-48a9-90f5-3802c30b0edd	MIGUEL BAINY R. DE FREITAS	miguelfreitas	miguelfreitas	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
22059e11-4639-406a-b070-e6f3ab17bf20	MIGUEL CORREA BARCELOS	miguelbarcellos	miguelbarcellos	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
47c82fae-53b5-42b3-a508-751aa7010d66	MIGUEL FARIAS MERCHED	miguelmerched	miguelmerched	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
47362a85-d827-48bc-a6b8-eb43074b3fa7	MIGUEL LIMOES DOS SANTOS	miguelsantos	miguelsantos	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
137e6123-14e4-42db-b4da-7e8a54dcaada	MILEIDI RIBEIRO MEDEIROS	mileidimedeiros	mileidimedeiros	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
14ef2679-cca9-40ce-956e-d229801dc497	MILENA FARIAS DA ROSA MARQUES	milenaosorio	milenaosorio	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
12f4ba8f-8040-4d12-95f4-b044fffeab5b	MILENA XAVIER DANDA	milenadanda	milenadanda	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
83803226-ddd9-4897-b506-5c943c745943	MILENE DE SOUZA CORREIA	milenecorreia	milenecorreia	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
18de4fb3-0937-40ff-883e-a619777edab8	MILENE DEL PONTE DUARTE	mileneduarte	mileneduarte	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
9365b266-6b17-4c37-8da6-771aea49bb38	MILENI KLASEN WACHHOLZ	mileniklasen	mileniklasen	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
882534a1-6f38-4881-85d0-09374aab0937	MILENY PINHEIRO MARQUES	milenymarques	milenymarques	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
ab030214-3328-43bf-88f7-d63d1b8a8ef2	MILLENA MACHADO DE OLIVEIRA	millenaoliveira	millenaoliveira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b6175b74-ea26-4338-b433-eeb6eaba3004	MIRELIA DENISE MOREIRA VIEIRA	mireliavieira	mireliavieira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
10833305-03c4-447e-bbc6-8da66d14b17e	MIRIAM NUNES GUTIERRES	miriamg	miriamg	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
1c3bba50-3871-4b96-adc2-f39a0abf16ca	MIRIAM S. LACKMAN GONCALVES	miriamlg	miriamlg	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
7f7757b7-9496-4435-9537-be3c5517de1c	MIRIAN CRISTIANE S. BRUM	mirianbrum	mirianbrum	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
6a302b13-2d58-4cb9-92cc-659d256efd62	MONICA	monica	monica	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
88d81dd0-9e28-4849-9b2a-878d32d41a91	MONICA CEZIMBRA KAGAWA	monicakagawa	monicakagawa	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
fc7796b9-8d61-43b3-a085-c3035ad0dfda	MONICA GONCALVES CARDOSO	monicacardoso	monicacardoso	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
bf011d39-ec33-48b6-8515-45c7697088f4	MONIQUE FARIA BRITTO	moniquebritto	moniquebritto	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
8ac858cd-34fb-4d2e-b684-f1f1b49a756f	MORGANA FONSECA DE SOUZA	morganasouza	morganasouza	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
57beb7d1-e161-49eb-9f9f-14fc29a96db3	MURILO SILVEIRA TAVARES	murilotavares	murilotavares	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
4825aa57-65a0-49d3-a163-1c17d8a736f1	NAIRA ROSANE MARQUES MEDEIROS	nairamedeiros	nairamedeiros	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
d2f9f0ed-66fd-4714-82c6-00604b707e50	NATALI BASILIO VALERAO	natali	natali	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b89e1824-f73c-451f-80c9-ef7ea5b1ee5e	NATALI GONÇALVES MELGARES	natalimelgares	natalimelgares	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
a78e7910-28e1-41cc-b4cd-bb2ab2740dce	NATALIA COSTA DA COSTA	nataliacosta	nataliacosta	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
e61adec4-4da2-4876-8c32-b823e11a03e9	NATALIA DA SILVEIRA COLISSI	nataliacolissi	nataliacolissi	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
65894dbb-7461-4588-bd8b-d0f108f70c2a	NATALIA MIELKE VARZIM	nataliavarzim	nataliavarzim	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
5d545458-9c30-4e37-82d7-d16d66e13ecd	NATALIA PTZLAFF SCHIAVON	natalias	natalias	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
f3091a36-e080-4816-a541-e5d25b30e84c	NATALIA RODRIGUES PEREIRA	nataliapereira	nataliapereira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
8c80434d-4bc8-4923-8b0b-498eb5b29ba4	NATALIA SBARAINI VOGT	nataliavogt	nataliavogt	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
cc321767-f9f8-441b-8902-15cc81502f93	NATALIA VAZ DA SILVA	nataliavaz	nataliavaz	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
eae3d928-2084-48fe-963f-acc3cdf91519	NATALIA VAZ DA SILVA (JP)	nataliasilva	nataliasilva	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
bfb84862-a434-47a0-ac6d-3c41a2b76f97	NATALY SILVA DA FONSECA	natalysilva	natalysilva	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
bcf84812-3c4b-435f-a9ca-29124910a8ca	NATANAEL PEREIRA RODRIGUES	natanaelr	natanaelr	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
db7daea0-b500-4b3e-9ea5-569b8f6dfadf	NATANI SILVA COUTINHO	natanisilva	natanisilva	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
2684153d-beee-4969-8244-57229eb39ce3	NATANIELE TELECH	natanieletelech	natanieletelech	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
92077290-c0dd-468a-92af-806acb6b400a	NATHALIA CORTEZ FERREIRA	nathaliaf	nathaliaf	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
be187eb2-2ce9-4e96-a221-8d69122de00c	NATHALIA CORTEZ FERREIRA	nathaliacortez	nathaliacortez	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
4be6e178-8efc-4d62-b24a-2cd81f21f786	NATHALIA PORTO - ESTAGIARIA	nathaliaporto	nathaliaporto	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
c4c49ed4-c083-42f3-89eb-76a284058878	NATHALIA SCHNEIDER	nathalias	nathalias	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
fd3e1031-6454-4b3a-a429-8aa1ae969e66	NATHALIA ZIBETT MAESTRI	nathaliam	nathaliam	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
2656669f-6ffd-43e4-a774-04c400063173	NATIELE BORGES GREQUE	natielegreque	natielegreque	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
c5710b1f-6919-4e6d-a097-e9ffdb9ef50d	NATIELE LEMOS DA SILVA	natielesilva	natielesilva	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
16fe744b-01eb-45ec-98fc-4933dcaf601f	NATIELIE DA SILVA MORAES	natielemoraes	natielemoraes	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
3a16bb7e-a270-4396-a3b9-3547441b3ab4	NAUANA FERREIRA JORGE	nauanajorge	nauanajorge	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
aa586798-011f-48f0-8230-8bd45484ec60	NEUSA DAIANE DA SILVA SOUZA	neusad	neusad	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
fc169da2-5658-4041-b722-03798bd41621	NEUSA ROSANE VEBER	neusaveber	neusaveber	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
d3c5819a-8e5d-42ab-b4b9-d932de3305d2	NICOLAS FERNANDES RODRIGUES	nicolasr	nicolasr	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
c4107bb6-dec2-49b9-9d70-4a04dd98270e	NICOLAS MADEIRA FLORES	nicolasf	nicolasf	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
95cd2523-a973-4b58-b26e-5ab3fb4849cf	NICOLAU FERREIRA PORTO JUNIOR	nicolaujunior	nicolaujunior	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
7013e27f-3865-4712-a1f6-1e7c98bb3171	NICOLE LAZZARIN DE AVILA	nicolelazzarin	nicolelazzarin	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
c334a22c-309d-4453-94d3-d441d9ac36ed	NILTON HAERTEL GOMES	niltong	niltong	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
3e56d81e-af9c-4c4f-bd2b-c57688918a68	NIURA ARMAS DA SILVA VIEIRA	niuravieira	niuravieira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
0ab18434-4d6d-43f8-9f1e-035e3a033d1d	NIVIA DA COSTA RODRIGUES	nivia	nivia	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
674188b6-5547-4257-9211-3a7d7f09c0e3	NIZAELLY FERREIRA SILVA	nizaellysilva	nizaellysilva	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
ae833371-97c8-4e3d-b9bf-b175c32b53a3	NUBIA ELIS VAZ DE OLIVEIRA	nubiaoliviera	nubiaoliviera	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
05a99752-dc24-4082-a4b7-ceb95ba67559	NUBIA RICKES	nubiarickes	nubiarickes	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
20b322e3-7b08-4005-9e06-ca4194b177aa	ODILSON BARBOSA E SILVA	odilson	odilson	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
1d5fda0b-d0c7-4e1c-bf1e-04ea2da30cd5	OMAR ODILON H M. DE L. E SILVA	odilon	odilon	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
6bdd7197-9d4d-4356-87d0-751f04eb4d0c	ONDINA LUCIA GONCALVES GARCIA	ondinagarcia	ondinagarcia	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
68f0a649-9d96-4902-b563-79011bd3b9fc	ORION CAMPELLO TELLES	orion	orion	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
e5e24601-4e73-4cf4-b845-1921c5e78e9e	OTAVIO DE SOUZA DOMINGUES	otaviodomingues	otaviodomingues	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
55cf7a69-86be-467d-a3bd-327c2d428587	OTAVIO NILMAR LARRE DE MOURA	otaviomoura	otaviomoura	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
7def8b75-1a14-4841-a84e-6f7f97824221	OTAVIO OLIVEIRA GUIMARAES	otaviog	otaviog	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
183dee53-622f-4f68-abd8-255a0de57109	OTAVIO SILVA CAMARGO	otaviosilva	otaviosilva	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
848f204e-3150-4226-87c5-30abc1b324ed	OTHELLO MOREIRA FABIAO NETO	othello	othello	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
9e50097d-8818-463d-bae2-838fd3f9d851	OTILIA DO CARMO SOUZA WURDIG	otilia	otilia	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
aee2f971-eaa2-4c28-a14c-682ba31a78be	PABLO BIERHALS STRELOW	pablostrelow	pablostrelow	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
9b973686-a676-44aa-9c50-f6542e38c280	PABLO SANTIN GAYGUER	pablosantin	pablosantin	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
36d7d02e-d6c5-41f3-8a9d-3ec9e5bab25c	PALMIRA DE BARROS DIAS SOUSA	palmirasousa	palmirasousa	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
4d9271e2-3097-4f68-a444-e7f2e4a1f93c	PALOMA BARCELLOS (JOVEM)	palomab	palomab	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
0d6de94b-405a-4915-aec4-25e509e9e997	PAMELA  DA SILVA COELHO	pamelacoelho	pamelacoelho	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
e7becadf-94ec-4b18-ba90-b1a5aca0ab39	PAMELA BUENO ISQUIERDO	pamelabueno	pamelabueno	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
7a3a5019-c416-4c07-910b-4da4a32964ae	PAMELA CHRISTINE CAMPELO KOHN	pamelakohn	pamelakohn	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
0356e688-9e38-4ace-94aa-2e704ae8e041	PAMELA COSTA COUTO	pamelacouto	pamelacouto	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
98e0b329-5a6f-466f-bf9f-f52dfe838523	PAMELA DILELIO DA ROSA	pamelarosa	pamelarosa	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
01c3f67d-4594-4302-848c-5cad3cab407c	PAMELA GONCALVES DA SILVA	pamelags	pamelags	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
e9166c80-2e18-4cb1-9e94-f5feaa510a49	PAMELA KAEZYNSKI MACIEL	pamelamaciel	pamelamaciel	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
755a0edc-0f0f-4b0e-8eca-8dd7c0984f24	PAOLA BRAGA CARDOSO	paolabraga	paolabraga	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
1f537164-0dd7-4304-acb0-9d38cdfe6746	PAOLA DOS SANTOS BICA	paolab	paolab	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
08c838fa-b0c6-4025-9121-1d4b63898a32	PAOLA DOS SANTOS SPECHT	paolaspecht	paolaspecht	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
c1167ae5-fc1e-4894-9803-089aba26d8fd	PAOLA MOREIRA DE ALMEIDA	paolaa	paolaa	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
2005c132-ad61-4529-8605-af12d49703e8	PAOLA REICHEL VIEIRA	paolavieira	paolavieira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
590afd97-7657-4699-a652-6003ac9a33d4	PATRICIA	patricia	patricia	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
12917aad-ef95-4832-93d7-34a8a1e9b404	PATRICIA ABRAHAM BARBOSA	patriciabarbosa	patriciabarbosa	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
a140d722-05f8-477e-8ed6-2646ee25cf8e	PATRICIA AFFELDT PETER	patriciap	patriciap	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
5794f9f3-f488-4922-b8d1-6bf3e7f114ed	PATRICIA ANTUNEZ SILVA	patriciaantunez	patriciaantunez	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
07c36d6b-e5f7-43da-9794-3eb1ad42eb09	PATRICIA BRAUM CARDOSO	patriciacardoso	patriciacardoso	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
de15240d-5b22-49c1-86b7-15b5bf61d4c6	PATRICIA DA SILVA DE AVILA	patriciaavila	patriciaavila	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
e4fd1ff8-5118-4515-b6ea-92c8e51547ea	PATRICIA DA SILVA LUIZ	patricialuiz	patricialuiz	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
2c4901dd-97d8-4805-9653-ffe953f4c43f	PATRICIA DE MELO TUCHE	patriciatuche	patriciatuche	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
6e830ab3-dd25-4c20-ae31-3cf9f8ba9679	PATRICIA DOS SANTOS SOARES	patriciasoares	patriciasoares	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
3d4ff7d6-2948-4de7-b464-fc3bddf33c58	PATRICIA FAGUNDES DO ESPIRITO	patriciasanto	patriciasanto	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
d2c55bb5-cc3f-4fd9-b74b-b7ce737c8680	PATRICIA FERNANDA D.S. BRAGA	patriciabraga	patriciabraga	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
9afbb4b8-7441-46b9-856b-56adc6155d19	PATRICIA LARROSA FREIRE	patriciafreire	patriciafreire	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
ec27fbbc-ecec-4a07-a747-eb9b771b4b8d	PATRICIA MASKE PETER	patriciapeter	patriciapeter	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
d739d634-0341-4fd2-8e34-bbbefeef5b48	PATRICIA MESQUITA SOUZA	patriciasouza	patriciasouza	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
f42901be-030f-4b43-8e13-6622c83b5d55	PATRICIA MESSERSCHMIDT	patriciame	patriciame	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
1ae210b8-38f2-45f7-813e-6d46e5bea86e	PATRICIA NUNES G. DE ALMEIDA	patriciaalmeida	patriciaalmeida	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
67be6484-3baf-4656-a9b8-d6ed1fac417b	PATRICIA NUNES LEIVAS	patricialeivas	patricialeivas	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b344f6ce-5a72-4a2d-9c2c-ebe6c404a8f9	PATRICIA PERES DE PERES	patriciaperes	patriciaperes	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
1a676524-2902-47e3-8460-a0f70b25bed0	PATRICIA R. NUNES BANDEIRA	patriciaba	patriciaba	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
0a899c63-c786-4125-b0bd-ddc7cd5eed9a	PATRICIA SACERDOTE M. SILVEIRA	patriciams	patriciams	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
ab44b956-98fd-4832-b4ad-90e90ef915c7	PATRICK MOREIRA PASSOS	patrickm	patrickm	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
5a78cdc1-4d7d-4d1d-a7fb-7c493163534f	PAULA DE VASCONCELLOS VARGAS	paulavargas	paulavargas	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
2caf0eef-4176-4bdd-b7e3-b0d0b1064728	PAULA DOS REIS AVILA	paulaa	paulaa	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
8065c8fb-1a30-4a40-924d-cff0eeb3348f	PAULA FERREIRA DE SOUZA	paulasouza	paulasouza	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
addd4793-1055-4d88-a2e9-5baa0022ea09	PAULA JEANE SOARES DA COSTA	paulajsc	paulajsc	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
47a217b6-6414-4a40-b835-84f12633b182	PAULA KROLOW TEIXEIRA	paulateixeira	paulateixeira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
0972a911-79bd-42d8-aa1b-34cc94be5988	PAULA MONIQUE MENDES PEREIRA	paulapereira	paulapereira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
4661ef48-987f-4256-a75b-6b65ec64238a	PAULA PARANHOS VERGARA	paulavergara	paulavergara	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
7dad1d2a-820d-43aa-b68f-c58c911e466d	PAULA RENATA MORAES CABEDA	paulacabeda	paulacabeda	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
c1724963-cacf-46b4-a81c-ff4bebf43917	PAULA SANTOS C. ANDREAZZA	paulac	paulac	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
ac591a63-9388-479b-b1ec-5cfdc0b1645e	PAULA TREVISOL GREQUE	paulagreque	paulagreque	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
965f36d3-6744-48d9-b3bd-f71bddd12229	PAULA VILELA MOTTA	paulamotta	paulamotta	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
2dc7a685-38ce-4673-965d-b349177f53a5	PAULO EDUARDO WINTER	paulowinter	paulowinter	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
187e8008-5de7-4978-ad88-c6f140dec208	PAULO FARIAS	paulofarias	paulofarias	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
47e86e8c-2178-45a3-8c80-37cfbe216c7d	PAULO INACIO LEMOS MACEDO	paulo	paulo	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
168aabcd-7222-4bab-b28a-2d5393aa9e02	PAULO ROBERTO A. SOARES	paulosoares	paulosoares	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
23600a4f-0bec-48ac-a3ff-bb1a5745d59c	PAULO ROBERTO MATTE	prmatte	prmatte	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
9a63124d-a42f-40d2-a484-a50c4eebb98f	PAULO ROBERTO O. ANTONELLO	paulorantonello	paulorantonello	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
4203226c-9b74-4aa8-91d1-43e590eb01e6	PAULO VENICIO F. DA SILVA	paulosilva	paulosilva	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
3fc47fab-5b55-4d16-83ec-df2703692b18	PEDRO EDUARDO D. HOCHMULLER	pedrohochmuller	pedrohochmuller	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
c90ede67-36e7-44a1-8900-f6c64583b017	PEDRO FUNARI PEREIRA	pedrofunari	pedrofunari	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
cc0e41d9-c6c8-48a3-8069-30b83324c906	PEDRO HENRIQUE GARCIA BARCELOS	pedrobarcelos	pedrobarcelos	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
afbfd8e8-9fa2-4c44-9d4d-7daedc2de4e6	PEDRO JUNIOR DE O. VOLCAN	pedrovolcan	pedrovolcan	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
aa7f6966-fbe9-4e8b-b318-2b761c054e2c	PEDRO ROGER ROSA DA FONSECA	pedrofonseca	pedrofonseca	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
025aa33e-6e11-4486-8ded-a6b43e934c22	PEDRO TERRA CALIL MACEDO	pedromacedo	pedromacedo	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
91d5f0f2-33d5-4966-836a-bb6b1ab08a0f	PIERRE GOUVEA PONTES	pierrepontes	pierrepontes	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
9daa8f89-c276-47c7-9848-2c3e4b4c96b9	PIERRE PEREIRA PINTADO	pierre	pierre	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
33f3d3ad-e2d1-474f-bfee-f3c77ea4dbfd	PIETRA FEDERAU DE OLIVEIRA	pietraoliveira	pietraoliveira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
f0e49de3-bf12-4a8e-8677-f2855a06a8c9	POTIRA OLIVEIRA DE BARROS	potira	potira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
45892fab-6363-4d7c-9297-6ccc52df7dee	PRICILLA  PORTO QUADRO	pricillaq	pricillaq	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
dc5ee48c-a669-43c4-bdd1-019ad64db24a	PRISCILA AVILA TAVARES	priscilatavares	priscilatavares	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
2de259ae-7da0-4aed-985d-b0a757742b21	PRISCILA BLANECK PEDROSO	priscilapedroso	priscilapedroso	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
614c50b6-cf9b-4b8c-82cf-df4019ecd88e	PRISCILA COLINES MESSIAS	priscilam	priscilam	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
7383dbb1-0347-4620-8cc9-74b1f8af8a11	PRISCILA DE MACEDO GOSN BRUM	priscilabrum	priscilabrum	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
8f18e1af-9322-4307-88b3-6149e438cc6a	PRISCILA G. D. DA S. AUGUSTO	priscilaalgusto	priscilaalgusto	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
844fb18d-e7c8-4298-87e4-7714db0e6f42	PRISCILA G.D. DA S. AUGUSTO	priscilad	priscilad	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
73cbbf7a-25ea-41fb-a9a5-d148f6b7d2ac	PRISCILA GRACIELA D.D SILVEIRA	priscilas	priscilas	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
984a5cd7-9799-4763-913d-33d942ada677	PRISCILA KRAUSE DO AMARAL	priscilaamaral	priscilaamaral	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b0b0139c-a8f5-45e1-8279-adc0ee2ff7dc	PRISCILA POZZA ARGOUD	priscilapozza	priscilapozza	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
f24cb654-ae2b-4d48-bd8f-a8f3d497220e	PRYSCILA PINTO LIMA	pryscilalima	pryscilalima	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
e59f2347-49b5-4205-b935-2c73d300b062	QUELEN RAQUEL ISLABAO	quelenislabao	quelenislabao	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
2ac423fd-0be2-461e-b97e-a9e645ff00a3	QUENIA NUNES MEIATTO CABRERA	queniacabrera	queniacabrera	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
f82c9814-ca28-4d59-9266-95a77972d43f	QUEZIA PEREIRA BRAGA BANDEIRA	queziab	queziab	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
d3ff8882-1515-4999-b8ef-8424c1e7f766	RAFAEL ACOSTA LEMOS	rafaellemos	rafaellemos	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
611cc5a5-4915-4326-b668-5e7a4bbd8f20	RAFAEL BUENO ORCY	rafaelorcy	rafaelorcy	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
04ddb2c1-e3a8-4914-b244-e7f67997c7cf	RAFAEL DE SOUZA DIAS	rafaeldias	rafaeldias	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
ecfcfc5d-1e3e-4085-b86c-5b926b867a24	RAFAEL MOURA DA LUZ	rafaelml	rafaelml	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
186fcba8-6e94-414e-8fd8-7ae0ba24f459	RAFAEL NEITZEL JOUGLARD	rafaelj	rafaelj	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b595d07c-5377-4518-a569-ae10caba6991	RAFAEL SILVEIRA LIMA	rafaellima	rafaellima	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
c97aed40-4e76-40c8-8d4c-6f0ddf959423	RAFAEL WERLI DA CRUZ	rafaelwerli	rafaelwerli	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
dff22a21-301e-445a-99fa-7f9d24ddd6b1	RAFAELA COSTA ELIZABETH	rafaelacosta	rafaelacosta	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
fd6327bb-2ee6-4d2b-9528-ceb869bde255	RAFAELA LOUREIRO LEITE KROLOW	rafaelakrolow	rafaelakrolow	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
44afcd0e-b73e-49ff-b943-5620fc6d7b9a	RAISSA DOS SANTOS CONCEICAO	raissasantos	raissasantos	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
24fcb2a5-49b5-41a6-bf5e-755adf9cec78	RAISSA HARTWIG DA SILVA	raissasilva	raissasilva	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
48cf52f7-7172-47bf-a767-a5c2bde1b4c0	RAISSA RIGON RIBOLI	raissariboli	raissariboli	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b5310ae2-eac1-4725-8894-ef0c46c90f3e	RALPH VIGHI DA ROSA	ralph	ralph	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
3b7de2d0-ddb9-47c7-b860-9f1bc36da38a	RAQUEL DE OLIVEIRA BARAO	raquelbarao	raquelbarao	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
addaeca9-e996-4fb0-af9d-fdd2481b42dc	RAQUEL FERNANDES LAUZ	raquellauz	raquellauz	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
57d5fd9f-cc07-439f-ba12-2008cc8cbb23	RAQUEL FISCHER	raquelfischer	raquelfischer	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
2118cdcc-aaed-43e6-a030-f814f507e4a9	RAQUEL FUENTES DOS SANTOS	raquelsantos	raquelsantos	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
e813e224-012a-42e5-a2bd-5f524533b3e6	RAQUEL M. VARGAS ALEXANDRE	raquelalexandre	raquelalexandre	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
9c84c942-326b-48fa-8ddb-f44fec9e1dc4	RAQUEL MOREIRA NUNES	raquelnunes	raquelnunes	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
197402f9-35b4-4d3a-8b14-43ef51a319a4	RAQUEL T. FAGONDES MORAES	raquelm	raquelm	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
dbbe1510-6440-4a04-a28d-a46cbfa86548	RAQUEL W. GOETZKE DE OLIVEIRA	raqueloliveira	raqueloliveira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
9ca9b24b-adcb-413d-a81b-3cd1fe9a1d7d	RAUL JABLONSKI JUNIOR	jablonski	jablonski	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
16a95556-960a-463d-b035-b58df3299012	RAYSSON DIAS DE LIMA	raysson	raysson	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
7a6de954-6dbd-44d5-b9e1-2300190819fc	REGIANE CAMARGO DA ROSA	regianerosa	regianerosa	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
c0bf3a72-7887-4940-91d9-bbd35604ad78	REGINALDO LUCEIRO VALADAO	reginaldov	reginaldov	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
dc1df95d-bedf-4320-854a-c14268fe3c16	REJANE OLIVEIRA BERTOLDO	rejanebertoldo	rejanebertoldo	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
f1c3276f-7bfc-44d0-81a0-1a27754aa02a	RENAN DE OLIVEIRA BARBOSA	renanbarbosa	renanbarbosa	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
23a1466e-3f06-40bf-8039-e363258d5c03	RENAN PABLO BITTENCOURT LOBATO	renanlobato	renanlobato	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
e107606e-5817-40b0-adf1-d5355e16a13f	RENATA DA SILVA XAVIER	renataxavier	renataxavier	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
04c2c0ac-1fbe-48d0-bedf-1a3ac2cd633c	RENATA JACCOTTET FREITAS	renataj	renataj	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b0098147-2db3-4a93-afbe-f0c3868996f1	RENATA MULLER ROSENTHAL	renatar	renatar	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
55a8f80b-012d-4ff1-9b8a-10d48fd27169	RENATA RIBEIRO DE SOUZA	renatasouza	renatasouza	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
5687e6eb-5320-47b3-951f-7b593139d197	RENATA VERNETTI GIUSTI	renatavg	renatavg	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
70c9b59e-8b0b-4a90-86eb-c0ea4484375f	RICARDO BETTIN FOSTER	ricardofoster	ricardofoster	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
a71dcd9f-b9eb-4d43-9f52-006fd695c509	RICARDO DOS SANTOS DE MEDEIROS	ricardomedeiros	ricardomedeiros	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b7789b35-466e-4425-8e7c-99c4bc3ce6fb	RICARDO FARIAS DA SILVA	ricardosilva	ricardosilva	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
7fd1f3ba-a289-43ca-b696-982f026e2f56	RICARDO FERREIRA ECHER	ricardoecher	ricardoecher	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
ca284c5d-c981-43f8-846f-1dbcde4a6a4a	RICARDO MACEDO BAINY	ricardobainy	ricardobainy	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b280d4a5-f01c-4cac-a7f1-1de1da01a108	RICARDO NUNES QUINEPER	ricardoquineper	ricardoquineper	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
033b14bf-4088-4200-9fa3-2c616eff022d	RICHARD EDUARDO D.E. DE PAULA	richardep	richardep	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
934a038f-3df0-4aa6-a482-3c20f104653c	RICHELE MOTA BATISTA	richelebatista	richelebatista	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
6ee20a88-3287-45e9-b1e6-a9448937b314	RILARY DA SILVA ARAUJO	rilary	rilary	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
cd5e403d-b266-4e71-8b1b-74d5d64473fd	RITA DE CACIA MORELES CORREA V	ritadecacia	ritadecacia	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
4e1db4a3-a772-4b34-960a-69ee90e1763b	RITA DE CASSIA BUENO DO NASCIM	ritan	ritan	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
eab90db6-d654-4716-97ac-12f8d7c81311	RITA DE CASSIA MOREIRA LOPES	ritalopes	ritalopes	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
c7261174-6d33-4160-8433-d4234c430df8	RITHIELE DE MATOS BRUM	rithielebrum	rithielebrum	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
69985cd2-546b-4802-be17-acf00c48b774	ROBERTA DALMOLIN B. DE ALMEIDA	robertaa	robertaa	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
d40b2b2a-59f2-4dc7-a4c8-4fbfcec81fa9	ROBERTA DE SOUZA RIBEIRO	robertaribeiro	robertaribeiro	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
0def89f8-8b4a-46fa-b857-a1b353fcaece	ROBERTA FIGUEIREDO	robertafiguered	robertafiguered	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
6020d5d6-7f44-45f5-9af1-766a05682f13	ROBERTO BERTEAUX ROBALDO	robertorobaldo	robertorobaldo	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
c2bf8613-528d-44e2-8931-f8fea536fc51	ROBERTO DA CONCEICAO ALMEIDA	robertoalmeida	robertoalmeida	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
8c94fe87-a26c-49a0-adab-a7907f64806e	ROBERTO DOS SANTOS HOLBIG	robertohilbig	robertohilbig	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
fa84a3ac-dbf5-426c-bcb9-299d98addd56	ROBERTO OSVALDO PONT ZAMBONATO	zambonato	zambonato	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
63919c2b-0392-4cd1-a0fc-e52363b16411	ROBERTO REINECKEN VON LAER	roberto_laer	roberto_laer	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
6c23291a-e6be-4ff0-a32e-c2fcfbbedc6c	ROBSON DO NASCIMENTO  BORBA	robsonborba	robsonborba	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
152319de-ad8c-4c75-aad3-f2aa966b960e	ROBSON I. CANDIA DA SILVA	robsonsilva	robsonsilva	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
2f6edcd0-6e2a-4f05-96e6-e527b0028b77	ROCHELE COSTA VAZ	rochelevaz	rochelevaz	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
225b11ac-14df-4e18-8d43-0ca2b033d395	RODRIGO BALDEZ MADEIRA	rodrigomadeira	rodrigomadeira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b045287d-c962-4cff-abb0-e21ccc215c47	RODRIGO BREZOLIN	brezolin	brezolin	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
cc81aba1-fa62-4ff6-982c-c60806bd4aff	RODRIGO DA SILVA DE BRITO	rodrigobritto	rodrigobritto	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
cf2f83ba-d4cb-4c5f-9153-37ae53230053	RODRIGO DE OLIVEIRA FERREIRA	rodrigoferreira	rodrigoferreira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
2b11bd4b-a035-42d6-b444-af0eb20bb019	RODRIGO FERREIRA GARCIA	rodrigogarcia	rodrigogarcia	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
fb5e14bb-fae6-4a86-9de4-d509bb716d9a	ROGERIO DA SILVA BITENCURT	rogeriodasilva	rogeriodasilva	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
c2f2dda4-bd58-4fd9-a012-84a2ca5dcbe2	ROGERIO ROSA DE SOUZA	rogeriosouza	rogeriosouza	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
c4849ad1-f244-4ccf-9294-b68650c6828b	ROMULO DAS NEVES MACIEL	romulomaciel	romulomaciel	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
959a0bfc-a815-4e0e-8670-72ee233328a0	RONI ALAN MARCADENTI	roni	roni	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
c211c16b-9dfe-4b63-a6ce-d8f69dfa22d4	ROSA HELENA MORAIS DOS SANTOS	rosasantos	rosasantos	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
e6854f15-f0b3-4dcb-9e43-b4cf68e61957	ROSALI AGUIAR MARQUES	rosalimarques	rosalimarques	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
44f436d6-b316-48f5-98c5-4b686a47d538	ROSANA RADTKE EINHARDT	rosanaeinhardt	rosanaeinhardt	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
5e00c75d-9239-4cd4-875b-8261af5a7b58	ROSANE DOS SANTOS DEVANTIER	rosanedevantier	rosanedevantier	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
9f9fa5a1-9655-41dc-8c1a-a17e3356bfa4	ROSANE ROSS DA CRUZ	rosanecruz	rosanecruz	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
0a3d4b32-e218-4413-8fcc-431d8f053339	ROSE MERI GONCALVES TERRA	roseterra	roseterra	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
e864dbf2-9c60-49a6-aab2-d8e5c3ef89ae	ROSELAINE BASTOS DA SILVA	roselainesilva	roselainesilva	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
240d1822-84ec-40c1-b8f4-aaa355452579	ROSELENA MEDEIROS DA ROCHA	roselenarocha	roselenarocha	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
297b787b-4b1c-4d35-b8b2-f78055b790a8	ROSELI ALVES MOREIRA	roselimoreira	roselimoreira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
2efb264f-1833-488e-87a2-ed5f6a1448cb	ROSEMAR VIEGAS LOPES	rosemarlopes	rosemarlopes	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
660cf98f-d606-4de0-9323-713becfcdaea	ROSILLANE COSTA MOREIRA	rosillanecosta	rosillanecosta	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
2f8ebcaf-c8d8-4c50-8183-f66f2fd83292	ROSIMEIRE RUBIO MARTINS	rosimeirerubio	rosimeirerubio	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
eaae3d37-a661-4089-b194-515f50d696f1	ROSSANA CORRALES MACIEL	rossanamaciel	rossanamaciel	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
7dc0b9c2-9035-4e21-927d-71c81bc7d9a4	RUANA FREITAS PEREIRA	ruanapereira	ruanapereira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
27906435-ce92-421b-8638-30dc0ed2e7b5	RUANA FREITAS PEREIRA	ruanap	ruanap	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
6912224c-a356-417e-8dd2-37905e0f4d5f	RUDINEI DUTRA SOARES	rudinei	rudinei	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
10188e99-47fa-4eab-bcdf-9b504e00124b	SABRINA CAMARGO	sabrinacamargo	sabrinacamargo	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
11f84778-6c3c-480c-afc9-ccaefd2c9071	SABRINA DE MATTOS TEIXEIRA	sabrinateixeira	sabrinateixeira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
984bcdc6-d269-4e85-a7d9-7959a9c404f2	SABRINA LACKMANN TEIXEIRA	sabrinal	sabrinal	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
8967b229-accf-46d6-a843-0513fe28c3cf	SAMANTA LOURENCO PEDROSO	samantapedroso	samantapedroso	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
0bbd8621-6c6c-4777-a48a-821d6a15ed5a	SANDRA RENATA RAMOS ROCKEMBACH	sandraramos	sandraramos	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
ed0ac70e-5447-474c-85a3-31cc5990c128	SANDRO DE MATTOS DIAS	sandro	sandro	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
da2d8fdd-5aca-4c77-869c-eda6618b38c2	SANDRO MOTA MACHADO DA SILVA	sandromota	sandromota	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
65bd21aa-052f-46bb-aaa3-9e2f374e5fd7	SANDRO VINICIUS ROSA DA SILVA	sandrosilva	sandrosilva	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
f85f66ad-0516-400b-8eb8-b7b82e1f3ecc	SAO LUIZ PN	saoluizpn	saoluizpn	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
c1c3c863-8ad1-4859-ba9a-c5b5d4d8b536	SARA (ESTAGIARIA FARMACIA)	sara	sara	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b3a3562d-0863-4231-9694-6e7336b57a53	SARA CAROLINE G. DA SILVA	sarasilva	sarasilva	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
0e7dd239-7586-4b33-9df9-81df94cc2895	SARA LEOPOLDO PAZETO	sarapazeto	sarapazeto	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b3ac9f84-c41b-44d5-9ed6-ecdc8adb2da7	SARAH CAROLINA DE BRUM VIEGAS	sarahviegas	sarahviegas	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
710e2319-2292-46fa-8606-13b4104947b5	SAULO DA CUNHA RECUERO	recuero	recuero	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
3f576ff5-417f-4f4c-b9f4-959abacd2f05	SCILLA LAZZAROTTO CORREIA LIMA	scilla	scilla	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
5156f4c9-77bc-411e-b612-568c6f832284	SENY ORESTES ROCUMBAK	seny	seny	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
8e3343be-b132-40d8-ad4f-be542f21cd7f	SERGIO CIOFFI TRAUNETTI	sergiotraunetti	sergiotraunetti	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
8bfae864-e104-4876-8ebf-69ba02ed4a3c	SERGIO HUMBERTO FACCINI SILVA	faccini	faccini	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
089c8395-6018-4bd1-9c86-298332a1c2d0	SERGIO LUIZ RICCI FALCHI	sergiofalchi	sergiofalchi	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
9fe92915-194e-479b-a2b1-6d684a2cb78a	SERGIO LUIZ VARGAS DE ANDREA	sergioandrea	sergioandrea	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
37801ace-e614-4beb-8500-74f37ff08d5c	SERGIO VENI VAISS FACHINELLI	sergiovaiss	sergiovaiss	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
d9c50959-0077-4359-8048-c27244da3b0d	SHAIANA CAMPELO SOUTO	shaianasouto	shaianasouto	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
3c607355-eb7f-4d62-88ac-30c26ba51b92	SHAIANE GRAOSKE B DE ARAUJO	shaianearaujo	shaianearaujo	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
68e9ea17-9db7-4efe-9762-7d61c67dd12d	SHAIANE MASCARENHAS SAMPAIO	shaianesampaio	shaianesampaio	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
03043030-a1b0-4c54-833c-af42395466bc	SHAIANE NUNES VAZ	shaianevaz	shaianevaz	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
be5aa3ae-1feb-488f-8990-d49f1dd75292	SHARON DE MELLO FERREIRA	sharon	sharon	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
c68ac736-29fc-453a-af88-e6b39ba00d00	SHEILA GONCALVES MACKEDANZ	sheilamackedanz	sheilamackedanz	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
39fc9897-8a55-4f0a-a273-9f7a8543c058	SIEGRID FEDERAU PINA	siegrid	siegrid	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
68623254-3364-4a7f-83e1-104258342580	SILVANA DE VARGAS SILVEIRA	silvanasilveira	silvanasilveira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
5516011e-78ee-4c26-8efa-f2b148b03bf9	SILVANA TEIXEIRA BRUM	silvanabrum	silvanabrum	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
193d2d7e-c8bc-4975-9535-1d2ff15403e5	SILVIA ARAUJO DA SILVA	silviasilva	silviasilva	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
cc543576-a9ae-4317-9180-62a5253840d2	SILVIA DA ROCHA DUARTE	silviaduarte	silviaduarte	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
ba600f3f-d585-4c8d-9f8e-b5d2eb0820f3	SILVIA GONCALVES FRIZZO	silviafrizzo	silviafrizzo	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
f45cfba8-66dc-4822-8b12-76e7fe6c77d6	SILVIA SAUERESSIG	silvias	silvias	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
431b9e39-e7e1-44c0-a170-40ae48832aa0	SILVIA STRINGARI FONSECA	silviafonseca	silviafonseca	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
dc36a55a-7058-4f37-a37f-ccf7a4beafda	SILVIO LUIS SOUZA REIS	silvioreis	silvioreis	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
51fba916-2532-46a6-abdb-d73e0a23e663	SIMONE BORGES AFONSO	simoneafonso	simoneafonso	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
45cd2db2-28d8-4fce-8012-d21d50cee266	SIMONE DA AGUAIR BANDEIRA	simonebandeira	simonebandeira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
062cfa00-1b91-421f-af81-e70793522ffd	SIMONE DA SILVA LIMA	simonelima	simonelima	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
fc10c649-c6ee-489d-987c-a3744654ef57	SIMONE DE SOUZA MARTINS	simonem	simonem	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
87c8d0c1-2556-441e-afad-4335ad99d0c9	SIMONE FARIAS DA CUNHA	simonecunha	simonecunha	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
43d39dc9-733a-4476-ae99-64f2b883c3a0	SIMONE GARCIA DA CRUZ DO COUTO	simonecouto	simonecouto	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
5055aa12-c43c-410b-b944-ba7c4c65f598	SIMONE LAUX	simonelaux	simonelaux	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
197331b7-0c16-43d4-84ca-9a402820ddb5	SIMONE MEDEIROS MARQUES	simonemarques	simonemarques	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
9181a234-603b-4b42-ad40-42d845c3c795	SIMONE SEVERO KERCHIRNE	simonek	simonek	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
d5387a3a-5038-44a1-ad46-8bcb4249223f	SIMONE SILVA DE ALMEIDA	simonealmeida	simonealmeida	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
10db1890-9b23-4d4f-b7ea-1b29e265873e	SIMONE SOUZA DA SILVA	simonesilva	simonesilva	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
060d84aa-a70b-4163-b9db-8e108e8e497d	SIMONE STERN VOIGT	simonev	simonev	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
811c101d-367f-442f-890b-7fb49b0f6508	SIMONI FERNANDES SOUSA	simonisousa	simonisousa	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
3208d466-0bce-4c69-b5b6-d02a55f78531	SOLANGE GUSMAO EXEQUIEL	solange	solange	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
738a74e0-83f4-4c5d-b9ee-1ab1f0ef5745	STEFANI HARTWIG HOLZ	stefaniholz	stefaniholz	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
77ed7deb-62ee-41e3-8797-bbb926fd52b1	STEFANI SALCEDO ALVES VIGANO	stefanivigano	stefanivigano	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
3df282d8-027f-412e-bd22-b1738b65dd16	STEFANIE AIRES DOS SANTOS	stefaniesantos	stefaniesantos	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
0514cc1a-a112-452e-8811-8c3441da953e	STEPHANE ALVES DE BARROS	stephanebarros	stephanebarros	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
2bec7594-e5ed-46f7-a868-72a9c1bbe56d	STEPHANIE CALEARO - ESTAGIARIA	stephaniec	stephaniec	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
42a4d667-7a38-4638-8d8f-9f694a32ae01	STEPHANIE D. S. DIEGUEZ OLMEDO	stephanieolmedo	stephanieolmedo	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
f05aa9a0-c08e-4e36-9d4b-e51d4acd64bc	STEPHANIE FONSECA GARCIA	stephanieg	stephanieg	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b535965e-872c-4538-837c-926c36e79774	STEPHANIE OSSANES MACHADO	stephaniem	stephaniem	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
dedc6327-6bba-43b8-bada-8217c78e9491	SUELEN CARDOSO FONSECA	suelenfonseca	suelenfonseca	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
0ba5225d-5474-4447-b45a-96fc2f93bf8c	SUELEN NUNES NUNES	suelennunes	suelennunes	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
3d7b2b41-1149-47c1-920c-9850adec7f06	SUELEN SILVEIRA ROSA	suelenrosa	suelenrosa	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
1be3ff49-8e08-4873-a67b-fd51d4f6bf7c	SUELEN SOARES LATORRE	suellenlatorre	suellenlatorre	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
15bd58ce-6c50-465d-90c8-da2f876bb0ac	SUELEN TEIXEIRA SORIA	suelens	suelens	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
056a75a7-32ff-4920-ad64-2e089e473560	SUELEN TUCHTENHAGEN DE BRITO	suelenbrito	suelenbrito	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
d93484a6-c509-4e96-b537-35701237df5d	SUELEN VARGAS FERREIRA	suelenf	suelenf	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b675849a-d311-403b-9674-05fcc2d270b1	SUELENA DE SOUZA BARBOSA	suelenabarbosa	suelenabarbosa	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
a326c5fb-1e00-4f7c-9a1d-5406bbb23384	SUI DOS SANTOS SOARES	sui	sui	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
12b000e5-550b-4751-8a68-67ef1a50fb05	SULMED	sulmed	sulmed	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
6d95b5b9-87c4-4cf2-9f14-773500861f34	SUSANA DIAS BULOW	susanabulow	susanabulow	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
80b5221b-e337-4234-aaa7-5715c58e4f38	SUZANA BERNAR ALMEIDA	suzanaalmeida	suzanaalmeida	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
75c96c9f-159f-41b3-9f92-d667c387222a	SUZANA CASARIN	suzanacasarin	suzanacasarin	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
02ab3e54-18f9-48e0-b723-37610265d69d	SUZANA NIZOLI BANDEIRA	suzanabandeira	suzanabandeira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
8729fa6f-7612-4e33-b04b-4b26ea91e915	SUZANA SACRAMENTO MARTINEZ	suzanamartinez	suzanamartinez	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
71a3b145-9bfe-4cbe-8bee-7b3e0546007d	TACIANA PINHEIRO BARCELOS	tacianabarcelos	tacianabarcelos	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
587555e0-97da-4a20-8ba4-f1c257db0e72	TAIANA MENDES MACHADO	taianamachado	taianamachado	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
e3ec99fe-5eb2-4ede-97ff-0f9c69fa96fd	TAIANE FERNANDES LUCENA	taianelucena	taianelucena	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
93d2751b-ac44-4c3b-ba93-5f4186168355	TAIANE MADRUGA DA VARA	taianev	taianev	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
2e24cca1-06ad-48cd-a5f0-2f7c993aa3b9	TAIANE OLIVEIRA DE SOUZA	taianesouza	taianesouza	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
14928c5f-2453-4363-b980-43e3152ec4f7	TAIANE RAQUEL PEREIRA MARTINS	taianemartins	taianemartins	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
5f6581f2-4d04-401f-baf7-bf276cfa030d	TAIARA DIAS VIEIRA	taiaravieira	taiaravieira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
89243ae5-9fac-498d-90e3-439f0ff62a75	TAICIR KHALED A. B. H. MAHMU	taicir	taicir	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b786c282-e93e-40d9-a169-f5f490753c6e	TAINA CONCEICAO DA SILVA	tainasilva	tainasilva	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
72a52c71-e064-4c88-9423-89a1deb22e27	TAINA FERNANDES	tainafernandes	tainafernandes	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
6ecdf0eb-b78f-491f-9291-a3d332b82e26	TAINA GULARTE REHLING	tainarehling	tainarehling	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
523dc3a1-c8f2-4dd5-8fce-bd2f000f4b87	TAINAN MADAIL BARBOZA	tainanbarboza	tainanbarboza	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
e17b32bc-6220-4852-bf1d-b2dffceaff01	TAIS DE OLIVEIRA CRUZ	taiscruz	taiscruz	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
e27c1e2b-6c98-482e-ab32-3d146d634226	TAIS MACEDO PERES	taismp	taismp	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
5865016e-260d-49d3-a5d3-5d4fac836d5b	TAISSANE DA CRUZ PEREIRA	taissanepereira	taissanepereira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
2e5fc2ca-a709-4963-8eb2-e5b8ff591b15	TALIENE PEREIRA PRESTES	talieneprestes	talieneprestes	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
16ab0258-0af1-47a9-99d0-793dfe4e6b1c	TALITA MACHADO DE SOUZA	talitas	talitas	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
503f1361-b565-4f80-bb25-c91fa74191ed	TALITA MARQUES DE OLIVEIRA	talitaoliveira	talitaoliveira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
7c3084e6-e802-4f21-81c3-e3d759a0ec33	TALITA VILA MARTINS	talitav	talitav	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
9afb845d-2c5b-4d14-8e60-163c46673789	TAMARA BONOW MUNCHOW	tamaramunchow	tamaramunchow	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b42ad4c0-7b4c-4be9-9c16-efea1e8b69fd	TAMARA MOTA	tamaramotta	tamaramotta	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
3f8041bb-3b08-4852-8cce-3f69cf8fda9a	TAMARA MOTTA (JOVEM APRENDIZ)	tamaramottaa	tamaramottaa	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
f842c9f2-8ff3-48f6-8f0a-3f67601c6bf9	TAMARA MOTTA NUNES DA ROSA(JV)	tamararosa	tamararosa	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
c1534582-cab1-45e1-8e6c-d2b3028f7030	TAMIRIS FERNANDES NORENBERG	tamirisn	tamirisn	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
01e1a111-bc70-40fe-9d8d-19f927b038e1	TANIA RAQUEL K. RODRIGUES	taniarodrigues	taniarodrigues	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
afcbc5d2-abb9-4ef7-8b17-af4acc69fa54	TANIELY DA COSTA BORIO	taniely	taniely	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
047865d4-7395-4203-980f-2e34adb8d499	TASSIA TAIS PEREIRA EBELING	taissaebeling	taissaebeling	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
e81a99d8-2247-41ef-8f7e-24e11316e111	TATIANE BUSS DILLI	tatianedilli	tatianedilli	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
38337900-3e78-4233-a74f-b25b5df2f129	TATIANE DE MORAES CUNHA	tatianecunha	tatianecunha	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
fd677c33-f654-488d-9726-353db0ff7422	TATIANE DUARTE GOVEIA	tatianegoveia	tatianegoveia	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
540afe19-19a5-4370-b722-6117e89351af	TATIANE ESCOUTO MIRAPALHETA	tatianem	tatianem	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
9bfb24c4-fef9-48f9-bd0e-f31f5275b697	TATIANE ESCOUTO MIRAPALHETA	tatianeescouto	tatianeescouto	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
381fac26-dbe7-4b11-a111-d25504e7d229	TATIANE FAGUNDES DUARTE	tatianeduarte	tatianeduarte	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
9e49beae-253a-4253-ac75-d715adb2e268	TATIANE FEIJO DE LIMA	tatianelima	tatianelima	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
ba80e962-9f39-4220-9fb0-1c85a9ec8b31	TATIANE MACEDO COIMBRA	tatianecoimbra	tatianecoimbra	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
1ed8fa1f-40be-4a13-923f-f437ea379ecd	TATIANE MACHADO BERG	tatianeberg	tatianeberg	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
2314a905-75d6-4969-8f0e-80efe2094eea	TATIANE MACHADO DIAS	tatianedias	tatianedias	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
53ec94f1-595c-44bb-8e01-25b4dca8ab6d	TATIANE MENEZES SIQUEIRA	tatianesiqueira	tatianesiqueira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
052e94a7-2200-4874-83b3-8a142415ef3c	TATIANE MESQUITA BORGES	tatianeborges	tatianeborges	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
80f22766-1736-4263-83f9-9a91b24e2ecc	TATIANE OLIVEIRA DE SOUZA	tatianesouza	tatianesouza	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
6e2b7d2d-e411-4b8c-b1c2-c94a0195d4c6	TAUA ALVES DE PEREIRA	tauapereira	tauapereira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
fddf8b41-0ca2-4216-ac57-eb868e9adfd2	TAUANE BONAZZA OLIVEIRA	tauanebonazza	tauanebonazza	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
0ac60739-efaa-41b5-ba42-0b50fd47b863	TAUFIK NADER ATALLAH	taufik	taufik	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
e34b8ccc-d007-4851-a81b-7fae1be35d3f	TAVANE PACHECO RIBEIRO	tavaneribeiro	tavaneribeiro	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
716f2a41-f78a-4646-a091-7f206bc0ac04	TAYANA BASTOS DA SILVA	tayanasilva	tayanasilva	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
1464ad02-c3f2-4d14-8d60-99106e7d8e51	TEREZA KLEIN	tereza	tereza	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
00239932-a48c-4d53-a50a-493c55bea6d4	TESTE TECNICO	testeti	testeti	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
df66ec6a-7aab-4762-81cb-bbc85501d067	THAINA SILVEIRA FERNANDES	thainafernandes	thainafernandes	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
4162800f-b935-4e55-be17-0fff6db0307d	THAIS CALDERIPE	thaiscalderipe	thaiscalderipe	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
42db7ebf-14cd-49db-b60c-8785e73693fd	THAIS CHAVES DE GOES	thaisg	thaisg	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
d3fb2631-8c9a-4e46-9f61-a8dd015a849c	THAIS DA COSTA NEUMANN	thaisn	thaisn	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
4e3ac1e9-4a4c-4cbd-a0ad-b73c6035c1d4	THAIS DE LYRA BERNASCONI	thaisbernasconi	thaisbernasconi	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
6e143287-4f39-44a0-b2b2-9a32be7c6990	THAIS DE SOUZA COSTA MARTINS	thaismartins	thaismartins	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
de986e32-2618-49ef-a747-cfeefa8f4ff4	THAIS DE SOUZA PEREIRA	thaisp	thaisp	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
043e7adb-8354-4c6d-bc01-cbd74a730eb8	THAIS HAVANA GONÇALVES CHAFADO	thaischafado	thaischafado	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
f250c26d-e5d9-4b71-a087-db833dab959c	THAIS SHAILLENE COSTA	thaiscosta	thaiscosta	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
0dc674b9-190c-4bab-bec9-eb4d441d1eca	THAIS SILVEIRA MASSOT ESTEVES	thaisesteves	thaisesteves	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
9f2e240c-0b93-42f2-9a23-7b38a93f4c2c	THALANA OLIVEIRA DA FONSECA	thalanafonseca	thalanafonseca	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
27d3452d-02c4-4894-9cb5-c348ffdc92ba	THALES FILIPE DELMONICO AGUIAR	thalesaguiar	thalesaguiar	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
f9ef0b0e-7733-4529-a169-5acd3326ed4c	THALIANE VARELA PIRES	thalianepires	thalianepires	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
49f0789a-e04f-4487-bb51-467593ea2f7b	THAMIRES LORENZET CUNHA SEUS	thamiresseus	thamiresseus	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
464e6b92-b923-4d33-94a6-b6a0c7dd0c92	THIAGO DE OLIVEIRA DE ANDRADE	thiagoandrade	thiagoandrade	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
0a04697c-303c-4417-8ab1-0ee4a3a22309	THIAGO FILOMENA LOMBARD	thiagol	thiagol	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
2197eb6b-46cb-4aef-b390-fc29dc6dd0b1	THIERRI KLUMB CANDIA	thierricandia	thierricandia	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
3b1e57b3-3357-40f3-9aad-7d847a8be654	THYAGO MEDINA LUSTOSA	thyagolustosa	thyagolustosa	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
3535b2b4-f800-4687-a7bb-260c8f8f765b	TIAGO DA SILVA ESCOBAR	tiagoescobar	tiagoescobar	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
0a04ebca-7e7e-4070-8d2c-423ddf45489c	TIAGO DE OLIVEIRA BATISTA	tiagobatista	tiagobatista	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
1d67026a-31c4-453e-9c53-4e5751684e58	TIAGO MARTINS TANHOT	tiagotanhot	tiagotanhot	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
9cac308a-31e0-43ac-ac65-49fe9f712072	TIAGO RODRIGUES TEIXEIRA	tiagoteixeira	tiagoteixeira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
ad13c545-fe89-4bb4-9293-9662cc6fc2f5	TUANE DE MATTOS PAIVA	tuanepaiva	tuanepaiva	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
70bb42b3-da85-459d-963c-70959dddd5c0	UAIS NAIN IBRAHIM	uais	uais	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
3afc92c5-464d-4a65-b5c6-e78c13b54729	UPA	upa	upa	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
1ebfdba5-7f95-4598-a5a4-de7d12565c0e	VAGNER DE SOUZA DOS SANTOS	vagnersantos	vagnersantos	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
c9629138-6d5b-4939-907a-b2f952cf8613	VALDETE OLIVITA STELLO	valdete	valdete	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
d363e741-15ff-48ed-8119-80f3e464b2f2	VALDIRENE CONCEICAO DOS SANTOS	valdirene	valdirene	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
27eb8e71-77e9-4a60-8649-31b9aaf06130	VALENTINA FARIAS TRAMONTIN	valentinat	valentinat	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
935e191a-eb59-4366-b6c0-7afaea46d77a	VALENTINA SOARES RODRIGUES	valentinasoares	valentinasoares	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
41613461-b7a6-4ded-9335-a9bf98770137	VALERIA DA CUNHA PERES	valeriaperes	valeriaperes	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
405c2725-9cd6-4e07-b9a2-6bc69a3d4b17	VALERIA DO CARMO DA SILVA	valeriasilva	valeriasilva	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
f11fee21-b1d0-4764-a40a-2c43b148d324	VALERIA FRANCA CAVALHEIRO	valeria	valeria	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
4ce205f0-53d8-4ff0-8afd-c8a7cffa1461	VALERIA SOARES DA SILVEIRA	valeriasilveira	valeriasilveira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
7e337da1-e4bc-4bc0-80cf-ab76ee72440d	VALERIA VIANA AGUIAR	valeriaaguiar	valeriaaguiar	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
ef4b4e03-9340-4dea-a351-a7549ef40f90	VALESCA RODRIGUES GUIMARAES	valescag	valescag	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
3fc98346-a415-4586-ba27-14d115721640	VANAINA CONCEIÇAO	vanainac	vanainac	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
85d3798b-80be-495b-854f-988f1b70dff6	VANESSA CASTRO DA SILVA	vanessasilva	vanessasilva	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
8ec74397-acd7-469a-ab01-41d3bf09506a	VANESSA DA SILVA DAMASCENO	vanessadasilva	vanessadasilva	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
1474cb98-0dcf-45e0-840c-11aff27a5672	VANESSA LOPES DA SILVA	vanessalopes	vanessalopes	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
de0e4e8c-0195-4b5a-b8d8-54b9cc856a11	VANESSA RIBEIRO GOULART	vanessarg	vanessarg	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
78adb8df-43de-431a-8ac4-ebd2f8bf8698	VANESSA RODRIGUES FARIAS	vanessafarias	vanessafarias	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
8a416996-e8d8-4da9-bcbc-f93e77cc7181	VANESSA SCHAFER VIEIRA	vanessavieira	vanessavieira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
0af7c927-e0ca-4519-8a4b-8813478a2381	VANESSA SOARES MENDES PEDROSO	vanessapedroso	vanessapedroso	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
67148f1c-6471-40f8-a726-f944940f4639	VANESSA STEUER MENNA	vanessamenna	vanessamenna	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
0085978c-6917-498b-913f-96088fa9126d	VARLEI SOUZA DE MOURA	varleimoura	varleimoura	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
026c792e-7627-45b4-9c44-294b0a5465b3	VARUNA POSSER DUARTE	varunaduarte	varunaduarte	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
583a4e89-4b54-43e1-baa2-df014aa94245	VERA LUCIA CUNHA FONSECA	verafonseca	verafonseca	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b322e221-42b8-4a8b-b434-3bc91bcf408a	VERENICE DA SILVA RIBEIRO	vereniceribeiro	vereniceribeiro	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
8e91858b-f5a2-452e-a878-01879de8110e	VERIDIANA OLIVEIRA TAVARES	veridianat	veridianat	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
05917d4b-c19b-4267-8d64-0fff33ee6d7d	VERIDIANA VALERIO FORMIGA	veridianaf	veridianaf	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
78e83e42-ca4e-4cdb-a266-6623dc3f4968	VERIDIANA VARGAS  WEIKAMP  DOS	veridiana	veridiana	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b1554dda-6d4d-41ce-9789-1670356dece7	VERONICA DE LIMA RODRIGUES	veronicalima	veronicalima	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
273d1cb6-2076-448e-9c05-f1328f21a7bd	VERONICA DINIZ MENEZES	veronicamenezes	veronicamenezes	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
5796f96e-b9e0-4869-a8e6-c0255831fdb9	VERONICA RITA DA VARA	veronicavara	veronicavara	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
fcd246ec-064a-447e-9cf4-b62e138a8c7e	VERUSCA GARCIA CHRIST	veruscachrist	veruscachrist	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
70c321eb-3f82-4837-bd2e-8d11b2a84ec7	VICENTE SKZYPEK ZANARDO	vicentezanardo	vicentezanardo	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
c00f0db8-9f8a-4f31-85b0-f506e214749c	VICTOR DOS SANTOS MACIEL	victormaciel	victormaciel	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
889efc07-2d10-405c-9b83-df7dfabac86a	VICTOR FELIPE DOS S. TEJADA	victortejada	victortejada	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
c0d31f36-24ed-48ae-95bc-788369b607e7	VICTORIA BARBOSA DOS SANTOS	victoriasantos	victoriasantos	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
54bbda8d-192a-4db5-aad2-3ead3b4b8d44	VIDIANE AIRES BARCELLOS	vidianebarcelos	vidianebarcelos	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
4a41e38a-f246-43ec-8f4e-85b54801f3c0	VINICIUS AVILA ZANOTELLI	vaz	vaz	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
3c3654f7-1ffe-4a2f-9fe4-eee09a268ca2	VINICIUS CENTENO	viniciuscenteno	viniciuscenteno	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
77de73de-9c3a-493f-90e8-353b5cfb6e4e	VINICIUS DE PAULA GUEDES	vinicius	vinicius	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
5aff78eb-8c2d-41fe-aac0-f368e964123a	VITOR FERREIRA GERUDE	vitorgerude	vitorgerude	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
478d1f5b-3b18-4957-8405-e7106c39f4d6	VITORIA DA SILVA KARNIKOWSKI	vitoriask	vitoriask	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
f3ff75dc-aeba-426e-8dd8-61f79f10da38	VITORIA LONGO VAGHETTI	vitoriavaghetti	vitoriavaghetti	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
beda7e63-3442-42d5-ba6f-87dfc2178787	VITORIA MILECH MESQUITA	vitoriamilech	vitoriamilech	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
64104db6-1a73-4643-a592-d5fe7e7a4aff	VITORIA NASCENTE MEIRELES	vitoriameireles	vitoriameireles	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
dd539789-c00b-4127-9b2a-81cae49173af	VITORIA PESTANA VALENTE	vitoriavalente	vitoriavalente	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
5c71c8fc-1627-47ef-b244-f3f60d4cd484	VITTORIA ALMEIDA DA VEIGA	vittoriaveiga	vittoriaveiga	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
b873a3b5-007b-4be4-a778-7322685b9099	VIVIAN BUENO RAOTA	vivianraota	vivianraota	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
0526dcd7-57aa-4963-b34d-2b197e11de7a	VIVIANE ANTUARTE ARGOUT	vivianeargout	vivianeargout	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
77c28225-2034-4041-9a39-40078998513a	VIVIANE DE OLIVEIRA AIRES	vivianeaires	vivianeaires	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
9d17cffa-bff1-4a6d-9fcf-389f28069be6	VIVIANE HERMANN SCHUBERT	vivianeh	vivianeh	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
be7d8160-0aa9-4882-9963-25a1ec7b4cc2	WAGNER DOS SANTOS ARAUJO	wagneraraujo	wagneraraujo	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
1f8794d7-d550-4824-b999-96e94e6b46bd	WANDERLEA WERNER XAVIER	wanderleaxavier	wanderleaxavier	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
e076c9d3-9037-4daa-840c-ddce783b08e4	WARTON ROCHA DE MAGALHAES	warton	warton	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
15180a47-14f1-4c6a-9a7e-2d84114b8178	WENDEL MORAES DAMASCENO	wendeld	wendeld	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
25e1862e-b3a6-493e-8ee9-116c3a1d6c67	WENDELL RODRIGUES DUARTE	wendell	wendell	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
bacce96c-4b4f-40e6-af7a-39cf359ffb2d	WILLIAM DUTRA LIMA	williamlima	williamlima	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
82e571a3-a25c-46c1-83dc-0edef50f729d	WILLIAM SINOTTI	williamsinotti	williamsinotti	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
7b9cadd5-b1ca-4896-8e33-8492b997b093	XENIA OLIVEIRA DIAS	xeniad	xeniad	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
5640aa4e-47e6-4970-b14e-5283d91e91f4	YASMIN CAMARGO BARROS	yasminbarros	yasminbarros	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
30761de9-c7ac-4897-a565-d92a4dc6042b	YASMIN DA SILVEIRA FREITAS	yasminfreitas	yasminfreitas	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
519c509a-d2af-45ca-9a17-84eba60b721e	YURE JAQUES OLIVEIRA	yureoliveira	yureoliveira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
77d02916-8465-4bed-ae05-fa57c0a9baf2	ZENEIDE PEREIRA DA SILVA DIAS	zeneide	zeneide	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
5444c4b1-a46d-459b-8132-b4c6d9cdeee4	ZOILAMAR MACHADO PETRUCCI	zoilamarp	zoilamarp	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
6ac6233f-63ca-4d6e-9387-9d71cd1a9af6	ZONIA DA ROCHA GONCALVES	zonia	zonia	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
9f78577e-19c0-4792-b74e-ba11e9fcc895	Estefanio Niemczewsk	8688	estefanio	estefanio@santacasadepelotas.com.br	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	384a9efb-4181-4949-b5e7-ada7d10d85d5	8ffbf951-0c8b-4299-aba8-04c5ec226db5	t	t	Analista de Desenvolvimento	\N	\N	2026-11-03 11:01:43.049665-03	2026-11-24 14:01:44.960757-03	t
7cfc09d5-3655-4260-b2a0-1cb90b881a88	LEANDRO BORBA DE OLIVEIRA	leandrooliveira	leandrooliveira	\N	$2a$10$bvYQLotmwLO/eIn43TEhf.gASQZBvEnukGzbW4X1ZGBa76ECWHYbm	5b0b9e46-1490-4b1f-955d-2f96a6e62418	\N	t	f	\N	\N	\N	2026-11-03 10:01:55.382459-03	2026-11-24 14:01:44.960757-03	t
d0c67c20-6146-445b-b34d-2c8dc3423acf	Master	00000	master	\N	$2a$10$UJ5o2nuT4/mpZXPE8n3h/OIIFZPgXU/Hoa9aOyIZxZsAl4r5iSOli	221860de-9ca6-4b33-abfc-21215480c61b	\N	t	t	\N	\N	\N	2026-11-24 14:01:44.960757-03	2026-11-24 14:01:44.960757-03	f
\.


--
-- Data for Name: usuarios_equipes; Type: TABLE DATA; Schema: public; Owner: mp_app
--

COPY public.usuarios_equipes (id, usuario_id, equipe_id, created_at, papel, ativo) FROM stdin;
00c0831a-b22a-4a78-a0a3-1efe60b829b0	bb70d913-9e9e-48a1-b07b-a744998f601a	6b69b5e5-c3db-4340-8feb-ddd5673ea1b7	2026-10-26 08:31:24.555976-03	atendente	t
f9264024-c034-430f-8aaf-de4ceb006841	e1eaa64d-b091-414e-ac53-f442f7170db3	6b69b5e5-c3db-4340-8feb-ddd5673ea1b7	2026-11-03 14:58:58.542539-03	atendente	t
3eaf91e1-6aab-46a5-a112-9eacf6561a77	0778a025-2b8a-4276-a036-b2b176e76e24	6b69b5e5-c3db-4340-8feb-ddd5673ea1b7	2026-11-03 14:58:58.5486-03	gestor	t
543dbbbd-7e21-4c23-a46b-9e176a7e4fa3	6873de4f-bb32-49d7-a9d2-f9cdbb004028	f2f142a8-f1fb-479d-b160-48bb9d989910	2026-11-03 14:58:58.552676-03	atendente	t
f11d0cba-189a-42aa-9e02-c2396d2fcd57	fb735ad6-9795-498a-82b9-7d31d5da13d8	d96f9cd3-cea6-44ad-ae56-13d1ba0b2e56	2026-11-03 14:58:58.557719-03	atendente	t
\.


--
-- Name: seq_chamados_protocolo; Type: SEQUENCE SET; Schema: public; Owner: mp_app
--

SELECT pg_catalog.setval('public.seq_chamados_protocolo', 1068, true);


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
-- Name: equipes_atendimento equipes_atendimento_slug_key; Type: CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.equipes_atendimento
    ADD CONSTRAINT equipes_atendimento_slug_key UNIQUE (slug);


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
-- Name: historico_importacoes_ramais historico_importacoes_ramais_pkey; Type: CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.historico_importacoes_ramais
    ADD CONSTRAINT historico_importacoes_ramais_pkey PRIMARY KEY (id);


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
-- Name: opcoes_campo_formulario opcoes_campo_formulario_campo_id_nome_key; Type: CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.opcoes_campo_formulario
    ADD CONSTRAINT opcoes_campo_formulario_campo_id_nome_key UNIQUE (campo_id, nome);


--
-- Name: opcoes_campo_formulario opcoes_campo_formulario_pkey; Type: CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.opcoes_campo_formulario
    ADD CONSTRAINT opcoes_campo_formulario_pkey PRIMARY KEY (id);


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
-- Name: ramais_internos ramais_internos_pkey; Type: CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.ramais_internos
    ADD CONSTRAINT ramais_internos_pkey PRIMARY KEY (id);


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
-- Name: idx_chamados_grupo; Type: INDEX; Schema: public; Owner: mp_app
--

CREATE INDEX idx_chamados_grupo ON public.chamados USING btree (grupo_atendimento_id);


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
-- Name: idx_opcoes_campo; Type: INDEX; Schema: public; Owner: mp_app
--

CREATE INDEX idx_opcoes_campo ON public.opcoes_campo_formulario USING btree (campo_id);


--
-- Name: idx_opcoes_campo_ativo; Type: INDEX; Schema: public; Owner: mp_app
--

CREATE INDEX idx_opcoes_campo_ativo ON public.opcoes_campo_formulario USING btree (campo_id, ativo);


--
-- Name: idx_ramais_ativo; Type: INDEX; Schema: public; Owner: mp_app
--

CREATE INDEX idx_ramais_ativo ON public.ramais_internos USING btree (ativo);


--
-- Name: idx_ramais_ramal; Type: INDEX; Schema: public; Owner: mp_app
--

CREATE INDEX idx_ramais_ramal ON public.ramais_internos USING btree (ramal);


--
-- Name: idx_ramais_setor; Type: INDEX; Schema: public; Owner: mp_app
--

CREATE INDEX idx_ramais_setor ON public.ramais_internos USING btree (setor);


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
-- Name: categorias categorias_grupo_atendimento_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.categorias
    ADD CONSTRAINT categorias_grupo_atendimento_id_fkey FOREIGN KEY (grupo_atendimento_id) REFERENCES public.equipes_atendimento(id) ON DELETE RESTRICT;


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
-- Name: chamados chamados_grupo_atendimento_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.chamados
    ADD CONSTRAINT chamados_grupo_atendimento_id_fkey FOREIGN KEY (grupo_atendimento_id) REFERENCES public.equipes_atendimento(id) ON DELETE RESTRICT;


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
-- Name: equipes_atendimento equipes_atendimento_gestor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.equipes_atendimento
    ADD CONSTRAINT equipes_atendimento_gestor_id_fkey FOREIGN KEY (gestor_id) REFERENCES public.usuarios(id) ON DELETE SET NULL;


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
-- Name: historico_importacoes_ramais historico_importacoes_ramais_usuario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.historico_importacoes_ramais
    ADD CONSTRAINT historico_importacoes_ramais_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES public.usuarios(id) ON DELETE SET NULL;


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
-- Name: opcoes_campo_formulario opcoes_campo_formulario_campo_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: mp_app
--

ALTER TABLE ONLY public.opcoes_campo_formulario
    ADD CONSTRAINT opcoes_campo_formulario_campo_id_fkey FOREIGN KEY (campo_id) REFERENCES public.campos_formulario(id) ON DELETE CASCADE;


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

\unrestrict JZUjb8F489yOZtlyPhMxIjTc6QoHzyL65FW2hbaCyaIFsD2q0dkCEuvsXJZhvBj

