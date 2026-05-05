# TicoAutos — GraphQL API

Servicio GraphQL independiente que comparte la misma base de datos y sistema de autenticación que el REST API de TicoAutos.

## Puertos

| Servicio       | Puerto |
|----------------|--------|
| Frontend       | 3000   |
| REST API       | 3001   |
| **GraphQL API**| **3002** |

## Setup

```bash
# 1. Instalar dependencias
npm install

# 2. Crear archivo .env basado en el ejemplo
cp .env.example .env
# Editar .env con la misma MONGODB_URI y JWT_SECRET que el REST API

# 3. Correr en modo desarrollo
npm run start:dev
```

## Playground

Una vez corriendo, abrí el playground en:
```
http://localhost:3002/graphql
```

## Autenticación

Las queries protegidas requieren el mismo JWT que el REST API. En el playground, agregá el header:
```json
{
  "Authorization": "Bearer TU_TOKEN_AQUI"
}
```

## Queries disponibles

### Públicas (sin token)

#### Listar vehículos con filtros
```graphql
query {
  vehicles(filters: {
    brand: "Toyota"
    minPrice: 5000
    maxPrice: 20000
    status: AVAILABLE
    page: 1
    limit: 10
  }) {
    total
    page
    totalPages
    hasNextPage
    data {
      _id
      brand
      model
      year
      price
      status
      mileage
      fuel
      transmission
      color
      images
      createdAt
      owner {
        name
        email
        phone
      }
    }
  }
}
```

#### Ver detalle de un vehículo
```graphql
query {
  vehicle(id: "VEHICLE_ID_AQUI") {
    _id
    brand
    model
    year
    price
    description
    status
    mileage
    fuel
    transmission
    color
    images
    createdAt
    owner {
      name
      email
      phone
    }
  }
}
```

#### Preguntas de un vehículo
```graphql
query {
  questionsByVehicle(vehicleId: "VEHICLE_ID_AQUI") {
    _id
    content
    createdAt
    askedBy {
      name
      email
    }
    answer {
      content
      createdAt
      answeredBy {
        name
      }
    }
  }
}
```

### Protegidas (requieren JWT)

#### Mi perfil
```graphql
query {
  me {
    _id
    name
    email
    phone
    status
    createdAt
  }
}
```

#### Mis vehículos publicados
```graphql
query {
  myVehicles {
    _id
    brand
    model
    year
    price
    status
    createdAt
  }
}
```

#### Mis preguntas (como comprador)
```graphql
query {
  myQuestions {
    _id
    content
    createdAt
    vehicle {
      brand
      model
      year
    }
    answer {
      content
      createdAt
    }
  }
}
```

#### Inbox (preguntas recibidas en mis vehículos)
```graphql
query {
  inbox {
    _id
    content
    createdAt
    askedBy {
      name
      email
    }
    vehicle {
      brand
      model
    }
    answer {
      content
    }
  }
}
```

## Estructura del proyecto

```
ticoautos-graphql/
├── src/
│   ├── auth/
│   │   ├── auth.module.ts       # JWT module
│   │   ├── jwt.guard.ts         # GqlAuthGuard + JwtStrategy
│   │   └── current-user.decorator.ts
│   ├── vehicles/
│   │   ├── vehicle.schema.ts    # Mongoose schema (misma estructura que REST)
│   │   ├── vehicle.type.ts      # GraphQL ObjectType + InputType
│   │   ├── vehicles.resolver.ts # Queries
│   │   ├── vehicles.service.ts  # Lógica de negocio
│   │   └── vehicles.module.ts
│   ├── users/
│   │   ├── user.schema.ts
│   │   └── users.module.ts      # Type + Resolver + Service + Module
│   ├── questions/
│   │   └── questions.module.ts  # Schema + Types + Resolver + Service + Module
│   ├── app.module.ts
│   └── main.ts
├── .env.example
├── package.json
└── tsconfig.json
```
