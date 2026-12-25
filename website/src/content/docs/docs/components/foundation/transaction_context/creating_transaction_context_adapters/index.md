---
title: "Creating TransactionContext adapters"
description: "In order to create an adapter you need to implement the ITransactionAdapter contract."
sidebar:
    label: "Creating adapters"
    order: 3
tags:
    - "transactioncontext"
    - "creating-adapters"
seo:
    keywords:
        - "TransactionContext"
        - "Creating adapters"
---

## Implementing your custom ITransactionAdapter

In order to create an adapter you need to implement the [`ITransactionAdapter`](/api/transaction-context/contracts/type-aliases/itransactionadapter/) contract.

## Implementing your custom ITransactionContext class

In some cases, you may need to implement a custom [`TransactionContext`](/api/transaction-context/core/classes/transactioncontext/) class to optimize performance for your specific technology stack. You can then directly implement the [`ITransactionContext`](/api/transaction-context/contracts/type-aliases/itransactioncontext/) contract.

## Further information

For further information refer to [`eridu-tech/transaction-context`](/api/transaction-context/core/) API docs.
