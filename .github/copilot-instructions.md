# Tests

- Si una PR no tiene tests, añade uno antes de que se apruebe.
- Escribe los tests en e2e/*.test.ts con bun:test. Nada de dependencias nuevas.
- Si la lógica que hay que probar está en un .astro, sácala a una función en src/data/ y que la página la use.
- Cada arreglo lleva un test con el caso que fallaba.
- Ejecuta los tests con bun test e2e/ antes de terminar.
- Nombra los tests en español, describiendo el caso.
