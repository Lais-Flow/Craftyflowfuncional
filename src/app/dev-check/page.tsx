import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';

const checklistItems = [
  { id: 'login', label: 'Login e Logout funcionam.' },
  { id: 'register', label: 'Registro/Seed de usuário funciona na primeira vez e bloqueia depois.' },
  { id: 'create_material', label: 'CRUD Materiais: Consigo criar um novo material.' },
  { id: 'read_material', label: 'CRUD Materiais: Consigo ver a lista de materiais.' },
  { id: 'update_material', label: 'CRUD Materiais: Consigo editar um material existente.' },
  { id: 'delete_material', label: 'CRUD Materiais: Consigo deletar um material.' },
  { id: 'unit_price_calc', label: 'Cálculo de valorUnitario de material é automático e correto.' },
  { id: 'create_product', label: 'CRUD Produtos: Consigo criar um novo produto com imagens.' },
  { id: 'pricing_calc', label: 'Precificação de produto mostra Materiais, Mão de Obra, Margem, Taxa e Preço Final.' },
  { id: 'publish_product', label: 'Consigo Publicar e Despublicar um produto.' },
  { id: 'catalog_view', label: 'Catálogo público (/catalogo) mostra apenas produtos publicados.' },
  { id: 'catalog_toggle', label: 'Catálogo só aparece se `catalogoAtivo` for `true` em Configurações.' },
  { id: 'whatsapp_link', label: 'Botão de WhatsApp no catálogo gera o link correto.' },
  { id: 'config_save', label: 'Consigo salvar as alterações na página de Configurações.' },
];

export default function DevCheckPage() {
  return (
    <div className="container mx-auto max-w-2xl py-10">
      <Card>
        <CardHeader>
          <CardTitle>Checklist de Validação Manual</CardTitle>
          <CardDescription>
            Use esta lista para testar as funcionalidades principais da aplicação antes de um deploy.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {checklistItems.map((item) => (
            <div key={item.id} className="flex items-center space-x-2">
              <Checkbox id={item.id} />
              <Label htmlFor={item.id} className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                {item.label}
              </Label>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
