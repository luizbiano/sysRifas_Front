export type EntityKey = 'perfil' | 'usuario' | 'produto' | 'premio'

export type FieldKind = 'text' | 'email' | 'password' | 'number' | 'date' | 'textarea' | 'select'
export type Field = {
  name: string
  label: string
  kind?: FieldKind
  required?: boolean
  createOnly?: boolean
  adminOnly?: boolean
  hint?: string
  options?: { value: string; label: string }[]
}

export type EntityDefinition = {
  key: EntityKey
  title: string
  singular: string
  description: string
  columns: { key: string; label: string; kind?: 'money' | 'date' | 'status' | 'number' }[]
  fields: Field[]
}

export const entities: Record<EntityKey, EntityDefinition> = {
  perfil: {
    key: 'perfil',
    title: 'Perfis',
    singular: 'Perfil',
    description: 'Perfis de acesso e permissões base do sistema.',
    columns: [
      { key: 'id', label: 'Código' },
      { key: 'descricao', label: 'Descrição' },
      { key: 'usr_inclusao', label: 'Incluído por' },
      { key: 'dt_inclusao', label: 'Cadastro', kind: 'date' }
    ],
    fields: [{ name: 'descricao', label: 'Descrição', required: true }]
  },
  usuario: {
    key: 'usuario',
    title: 'Usuários',
    singular: 'Usuário',
    description: 'Pessoas cadastradas e seus perfis de acesso.',
    columns: [
      { key: 'id', label: 'Código' },
      { key: 'nome', label: 'Nome' },
      { key: 'email', label: 'E-mail' },
      { key: 'id_perfil', label: 'Perfil' },
      { key: 'dt_inclusao', label: 'Cadastro', kind: 'date' }
    ],
    fields: [
      { name: 'nome', label: 'Nome completo', required: true },
      { name: 'email', label: 'E-mail', kind: 'email', required: true },
      { name: 'dt_nascimento', label: 'Data de nascimento', kind: 'date', required: true },
      { name: 'telefone', label: 'Telefone', required: true },
      { name: 'senha', label: 'Senha inicial', kind: 'password', createOnly: true, required: true, hint: 'Mínimo de 12 caracteres. A senha não é exibida na edição.' },
      { name: 'id_perfil', label: 'Perfil de acesso', kind: 'select', required: true, options: [
        { value: '001', label: 'Administrador' },
        { value: '002', label: 'Vendedor' },
        { value: '003', label: 'Comprador' }
      ] }
    ]
  },
  produto: {
    key: 'produto',
    title: 'Produtos',
    singular: 'Produto',
    description: 'Catálogo de produtos e saldo disponível para novos prêmios.',
    columns: [
      { key: 'nome', label: 'Produto' },
      { key: 'categoria', label: 'Categoria' },
      { key: 'id_vendedor', label: 'Vendedor' },
      { key: 'valor_referencia', label: 'Valor referência', kind: 'money' },
      { key: 'estoque_total', label: 'Estoque total', kind: 'number' },
      { key: 'estoque_disponivel', label: 'Disponível', kind: 'number' }
    ],
    fields: [
      { name: 'id_vendedor', label: 'ID do vendedor', adminOnly: true, createOnly: true, required: true },
      { name: 'nome', label: 'Nome do produto', required: true },
      { name: 'descricao', label: 'Descrição', kind: 'textarea' },
      { name: 'categoria', label: 'Categoria' },
      { name: 'valor_referencia', label: 'Valor de referência (R$)', kind: 'number' },
      { name: 'imagem_url', label: 'URL da imagem' },
      { name: 'estoque_inicial', label: 'Estoque inicial', kind: 'number', createOnly: true, required: true }
    ]
  },
  premio: {
    key: 'premio',
    title: 'Prêmios',
    singular: 'Prêmio',
    description: 'Prêmios exclusivos, vinculados diretamente a um produto com consumo de saldo.',
    columns: [
      { key: 'titulo', label: 'Prêmio' },
      { key: 'id_produto', label: 'Produto vinculado' },
      { key: 'id_vendedor', label: 'Vendedor' },
      { key: 'quantidade', label: 'Consumo', kind: 'number' },
      { key: 'valor_estimado', label: 'Valor estimado', kind: 'money' },
      { key: 'status', label: 'Situação', kind: 'status' }
    ],
    fields: [
      { name: 'id_vendedor', label: 'ID do vendedor', adminOnly: true, createOnly: true, required: true },
      { name: 'id_produto', label: 'ID do produto', createOnly: true, required: true, hint: 'Selecione um ID da tabela Produtos. A API valida a propriedade.' },
      { name: 'titulo', label: 'Título do prêmio', required: true },
      { name: 'descricao', label: 'Descrição', kind: 'textarea' },
      { name: 'valor_estimado', label: 'Valor estimado (R$)', kind: 'number' },
      { name: 'quantidade', label: 'Quantidade consumida do produto', kind: 'number', required: true, createOnly: true, hint: 'Uma unidade por padrão. A API desconta o saldo no cadastro.' }
    ]
  }
}

export const entityList: EntityDefinition[] = [
  entities.perfil, entities.usuario, entities.produto, entities.premio
]

export function isProtectedRecord(entity: EntityKey, id: string): boolean {
  return (entity === 'usuario' && id === '001') ||
    (entity === 'perfil' && ['001', '002', '003'].includes(id))
}
