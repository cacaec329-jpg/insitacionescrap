export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      clientes: {
        Row: {
          ciudad: string | null
          created_at: string
          direccion: string | null
          email: string | null
          id: string
          nombre: string
          observaciones: string | null
          owner_id: string
          telefono: string | null
          updated_at: string
          whatsapp: string | null
        }
        Insert: {
          ciudad?: string | null
          created_at?: string
          direccion?: string | null
          email?: string | null
          id?: string
          nombre: string
          observaciones?: string | null
          owner_id: string
          telefono?: string | null
          updated_at?: string
          whatsapp?: string | null
        }
        Update: {
          ciudad?: string | null
          created_at?: string
          direccion?: string | null
          email?: string | null
          id?: string
          nombre?: string
          observaciones?: string | null
          owner_id?: string
          telefono?: string | null
          updated_at?: string
          whatsapp?: string | null
        }
        Relationships: []
      }
      materiales: {
        Row: {
          activo: boolean
          categoria: Database["public"]["Enums"]["material_categoria"]
          color: string | null
          costo_unitario: number
          created_at: string
          id: string
          imagen_url: string | null
          nombre: string
          notas: string | null
          owner_id: string
          sku: string | null
          stock: number
          stock_critico: number
          stock_minimo: number
          ubicacion: string | null
          unidad: string
          updated_at: string
        }
        Insert: {
          activo?: boolean
          categoria?: Database["public"]["Enums"]["material_categoria"]
          color?: string | null
          costo_unitario?: number
          created_at?: string
          id?: string
          imagen_url?: string | null
          nombre: string
          notas?: string | null
          owner_id: string
          sku?: string | null
          stock?: number
          stock_critico?: number
          stock_minimo?: number
          ubicacion?: string | null
          unidad?: string
          updated_at?: string
        }
        Update: {
          activo?: boolean
          categoria?: Database["public"]["Enums"]["material_categoria"]
          color?: string | null
          costo_unitario?: number
          created_at?: string
          id?: string
          imagen_url?: string | null
          nombre?: string
          notas?: string | null
          owner_id?: string
          sku?: string | null
          stock?: number
          stock_critico?: number
          stock_minimo?: number
          ubicacion?: string | null
          unidad?: string
          updated_at?: string
        }
        Relationships: []
      }
      movimientos_inventario: {
        Row: {
          cantidad: number
          costo_unitario: number | null
          created_at: string
          id: string
          material_id: string
          motivo: string | null
          owner_id: string
          referencia: string | null
          tipo: Database["public"]["Enums"]["movimiento_tipo"]
        }
        Insert: {
          cantidad: number
          costo_unitario?: number | null
          created_at?: string
          id?: string
          material_id: string
          motivo?: string | null
          owner_id: string
          referencia?: string | null
          tipo: Database["public"]["Enums"]["movimiento_tipo"]
        }
        Update: {
          cantidad?: number
          costo_unitario?: number | null
          created_at?: string
          id?: string
          material_id?: string
          motivo?: string | null
          owner_id?: string
          referencia?: string | null
          tipo?: Database["public"]["Enums"]["movimiento_tipo"]
        }
        Relationships: [
          {
            foreignKeyName: "movimientos_inventario_material_id_fkey"
            columns: ["material_id"]
            isOneToOne: false
            referencedRelation: "materiales"
            referencedColumns: ["id"]
          },
        ]
      }
      ventas: {
        Row: {
          id: string
          owner_id: string
          producto_id: string | null
          cliente_id: string | null
          concepto: string
          monto: number
          fecha: string
          notas: string | null
          created_at: string
        }
        Insert: {
          id?: string
          owner_id: string
          producto_id?: string | null
          cliente_id?: string | null
          concepto: string
          monto?: number
          fecha?: string
          notas?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          owner_id?: string
          producto_id?: string | null
          cliente_id?: string | null
          concepto?: string
          monto?: number
          fecha?: string
          notas?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ventas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      gastos: {
        Row: {
          id: string
          owner_id: string
          categoria: string
          concepto: string
          monto: number
          fecha: string
          notas: string | null
          created_at: string
        }
        Insert: {
          id?: string
          owner_id: string
          categoria?: string
          concepto: string
          monto?: number
          fecha?: string
          notas?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          owner_id?: string
          categoria?: string
          concepto?: string
          monto?: number
          fecha?: string
          notas?: string | null
          created_at?: string
        }
        Relationships: []
      }
      cartera: {
        Row: {
          id: string
          owner_id: string
          cliente_id: string | null
          concepto: string
          monto_total: number
          monto_pagado: number
          fecha_vencimiento: string
          estado: string
          notas: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          owner_id: string
          cliente_id?: string | null
          concepto: string
          monto_total?: number
          monto_pagado?: number
          fecha_vencimiento: string
          estado?: string
          notas?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          owner_id?: string
          cliente_id?: string | null
          concepto?: string
          monto_total?: number
          monto_pagado?: number
          fecha_vencimiento?: string
          estado?: string
          notas?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cartera_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      abonos_cartera: {
        Row: {
          id: string
          cartera_id: string
          owner_id: string
          monto: number
          fecha: string
          notas: string | null
          created_at: string
        }
        Insert: {
          id?: string
          cartera_id: string
          owner_id: string
          monto?: number
          fecha?: string
          notas?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          cartera_id?: string
          owner_id?: string
          monto?: number
          fecha?: string
          notas?: string | null
          created_at?: string
        }
        Relationships: []
      }
      moldes: {
        Row: {
          id: string
          owner_id: string
          nombre: string
          categoria: string
          largo: number
          ancho: number
          alto: number
          pestanas: number
          material: string
          observaciones: string | null
          svg_content: string | null
          imagen_url: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          owner_id: string
          nombre: string
          categoria?: string
          largo?: number
          ancho?: number
          alto?: number
          pestanas?: number
          material?: string
          observaciones?: string | null
          svg_content?: string | null
          imagen_url?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          owner_id?: string
          nombre?: string
          categoria?: string
          largo?: number
          ancho?: number
          alto?: number
          pestanas?: number
          material?: string
          observaciones?: string | null
          svg_content?: string | null
          imagen_url?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      productos: {
        Row: {
          id: string
          owner_id: string
          nombre: string
          molde_id: string | null
          materiales: Json
          precio: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          owner_id: string
          nombre: string
          molde_id?: string | null
          materiales?: Json
          precio?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          owner_id?: string
          nombre?: string
          molde_id?: string | null
          materiales?: Json
          precio?: number
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "productos_molde_id_fkey"
            columns: ["molde_id"]
            isOneToOne: false
            referencedRelation: "moldes"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          full_name: string | null
          id: string
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "user"
      material_categoria:
        | "cartulina"
        | "papel"
        | "vinilo"
        | "cinta"
        | "flor"
        | "chocolate"
        | "peluche"
        | "globo"
        | "decoracion"
        | "accesorio"
        | "otro"
      movimiento_tipo: "entrada" | "salida" | "ajuste"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "user"],
      material_categoria: [
        "cartulina",
        "papel",
        "vinilo",
        "cinta",
        "flor",
        "chocolate",
        "peluche",
        "globo",
        "decoracion",
        "accesorio",
        "otro",
      ],
      movimiento_tipo: ["entrada", "salida", "ajuste"],
    },
  },
} as const
