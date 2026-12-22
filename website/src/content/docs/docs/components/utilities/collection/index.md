---
title: "Collection"
description: "The eridu-tech/collection component provides a fluent, convenient wrapper for working with a Array, Iterable and AsyncIterable."
sidebar:
    label: "Collection"
    order: 1
tags:
    - "utilities"
seo:
    keywords:
        - "Utilities"
---

The `eridu-tech/collection` component provides a fluent, convenient wrapper for working with a `Array`, `Iterable` and `AsyncIterable`.

## Creating a collection

You can create a collection from an any object thats implements the `Iterable` or `ArrayLike` contract.

Create a collection from an `Array`:

```ts file=./samples/create-from-array.ts

```

Create a collection from an `string`:

```ts file=./samples/create-from-string.ts

```

Create a collection from a `Set`:

```ts file=./samples/create-from-set.ts

```

Create a collection from a `Map`:

```ts file=./samples/create-from-map.ts

```

Create collection from your own object that implements `Iterable` contract:

```ts file=./samples/create-from-iterable.ts

```

Create collection from your own object that implements `ArrayLike` contract:

```ts file=./samples/create-from-array-like.ts

```

## Immutability

The collection is imutable, meaning that all methods will return a new collection and not modify the original collection.

```ts file=./samples/immutability.ts

```

## Acessing elements from a collection

To access elements from a collection you can use the [`get`](#get) method.
The [`get`](#get) method will return the item at the specified index.
If the index is out of bounds, it will return null.

```ts file=./samples/access-get.ts

```

If you want to get the item at the specified index but return a default value if the index is out of bounds,
you can use the [`getOr`](#get_or) method.

```ts file=./samples/access-get-or.ts

```

If you want to get the item at the specified index and throw an error if the index is out of bounds,
you can use the [`getOrFail`](#get_or_fail) method.

```ts file=./samples/access-get-or-fail.ts

```

> [!NOTE]
>
> All methods that ends with `Or` will return the item if it exists or a default value.
>
> All methods that ends with `OrFail` it will return the item if it exists or throw an error.

## Iterating over a collection

Since it is `Iterable` you can also use the `for of` loop to iterate over a collection.

```ts file=./samples/iterate.ts

```

## Modifying and filtering a collection

You can modify the collection by using for example the [`map`](#map) method:

```ts file=./samples/modify-map.ts

```

You can filter the collection by using for example the [`filter`](#filter) method:

```ts file=./samples/modify-filter.ts

```

> [!NOTE]
>
> All methods that iterate, modify, or filter the collection expect a callback function with three arguments in the following order
>
> 1.  `item`: The current element being processed.
>
> 2.  `index`: The index of the current element.
>
> 3.  `collection`: The original collection being traversed.
>
> ```ts file=./samples/callback-arguments.ts
>
> ```

## Types of collections

The library includes 3 types of collections:

- `ListCollection` implements the `ICollection` contract and uses `Array` internally.

- `IterableCollection` implements the `ICollection` contract and uses `Iterable` internally.
  It only filters and transforms items when you loop through or access its items.

- `AsyncIterableCollection` implements the `IAsyncCollection` contract and uses `AsyncIterable` internally.
  It only filters and transforms items when you loop through or access its items.

## Serialization and deserialization

The `ListCollection` and `IterableCollection` classes supports serialization and deserialization, allowing you to easily convert instances to and from serialized formats. However, registration is required first:

Serializing and deserializing `ListCollection`:

```ts file=./samples/serialize-list-collection.ts

```

Serializing and deserializing `IterableCollection`:

```ts file=./samples/serialize-iterable-collection.ts

```

## Available Methods

For the remaining of the documentation, we'll discuss each method available on the `ICollection` contract.

### Instance methods

| Method                          | Method                         | Method                          |
| ------------------------------- | ------------------------------ | ------------------------------- |
| [after](#after)                 | [insertAfter](#insert_after)   | [set](#set)                     |
| [afterOr](#after_or)            | [insertBefore](#insert_before) | [shuffle](#shuffle)             |
| [afterOrFail](#after_or_fail)   | [isEmpty](#is_empty)           | [size](#size)                   |
| [append](#append)               | [isNotEmpty](#is_not_empty)    | [skip](#skip)                   |
| [average](#average)             | [join](#join)                  | [skipUntil](#skip_until)        |
| [before](#before)               | [keys](#keys)                  | [skipWhile](#skip_while)        |
| [beforeOr](#before_or)          | [last](#last)                  | [slice](#slice)                 |
| [beforeOrFail](#before_or_fail) | [lastOr](#last_or)             | [sliding](#sliding)             |
| [change](#change)               | [lastOrFail](#last_or_fail)    | [sole](#sole)                   |
| [chunk](#chunk)                 | [map](#map)                    | [some](#some)                   |
| [chunkWhile](#chunk_while)      | [max](#max)                    | [sort](#sort)                   |
| [collapse](#collapse)           | [median](#median)              | [split](#split)                 |
| [count](#count)                 | [min](#min)                    | [sum](#sum)                     |
| [countBy](#count_by)            | [nth](#nth)                    | [take](#take)                   |
| [crossJoin](#cross_join)        | [padEnd](#pad_end)             | [takeUntil](#take_until)        |
| [difference](#difference)       | [padStart](#pad_start)         | [takeWhile](#take_while)        |
| [entries](#entries)             | [page](#page)                  | [tap](#tap)                     |
| [every](#every)                 | [partition](#partition)        | [toArray](#to_array)            |
| [filter](#filter)               | [percentage](#percentage)      | [toIterator](#to_iterator)      |
| [filter](#validate)             | [pipe](#pipe)                  | [toMap](#to_map)                |
| [first](#first)                 | [prepend](#prepend)            | [toRecord](#to_record)          |
| [firstOr](#first_or)            | [reduce](#reduce)              | [unique](#unique)               |
| [firstOrFail](#first_or_fail)   | [reject](#reject)              |                                 |
| [flatMap](#flat_map)            | [repeat](#repeat)              | [when](#when)                   |
| [forEach](#for_each)            | [reverse](#reverse)            | [whenEmpty](#when_empty)        |
| [get](#get)                     | [searchFirst](#search_first)   | [whenNot](#when_not)            |
| [getOr](#get_or)                | [searchLast](#search_last)     | [whenNotEmpty](#when_not_empty) |
| [getOrFail](#get_or_fail)       |                                | [zip](#zip)                     |
| [groupBy](#group_by)            |                                |                                 |

### Static methods

- [concat](#concat)
- [difference](#difference)
- [zip](#zip)

## Instance methods

### after

The `after` method returns the item that comes after the first item that matches `predicateFn`.
If the collection is empty or the `predicateFn` does not match or matches the last item then `null` is returned.

```ts file=./samples/after.ts

```

### afterOr {#after_or}

The `afterOr` method returns the item that comes after the first item that matches `predicateFn`.
If the collection is empty or the `predicateFn` does not match or matches the last item then `defaultValue` is returned.

```ts file=./samples/after-or.ts

```

### afterOrFail {#after_or_fail}

The `afterOrFail` method returns the item that comes after the first item that matches `predicateFn`.
If the collection is empty or the `predicateFn` does not match or matches the last item then an error is thrown.

```ts file=./samples/after-or-fail.ts

```

### append

The `append` method adds `Iterable` to the end of the collection.

```ts file=./samples/append.ts

```

### average

The `average` method returns the average of all items in the collection. If the collection includes other than number items an error will be thrown.
If the collection is empty an error will also be thrown.

```ts file=./samples/average.ts

```

### before

The `before` method returns the item that comes before the first item that matches `predicateFn`.
If the `predicateFn` does not match or matches the first item then null is returned.

```ts file=./samples/before.ts

```

### beforeOr {#before_or}

The `beforeOr` method returns the item that comes before the first item that matches `predicateFn`.
If the collection is empty or the `predicateFn` does not match or matches the first item then `defaultValue` is returned.

```ts file=./samples/before-or.ts

```

### beforeOrFail {#before_or_fail}

The `beforeOrFail` method returns the item that comes before the first item that matches `predicateFn`.
If the collection is empty or the `predicateFn` does not match or matches the first item then an error is thrown.

```ts file=./samples/before-or-fail.ts

```

### change

The `change` method changes only the items that passes `predicateFn` using `mapFn`.

```ts file=./samples/change.ts

```

### chunk

The `chunk` method breaks the collection into multiple, smaller collections of size `chunkSize`.
If `chunkSize` is not divisible with total number of items then the last chunk will contain the remaining items.

```ts file=./samples/chunk.ts

```

### chunkWhile {#chunk_while}

The `chunkWhile` method breaks the collection into multiple, smaller collections based on the evaluation of `predicateFn`.
The chunk variable passed to the `predicateFn` may be used to inspect the previous item.

```ts file=./samples/chunk-while.ts

```

### collapse

The `collapse` method collapses a collection of iterables into a single, flat collection.

```ts file=./samples/collapse.ts

```

### count

The `count` method returns the total number of items in the collection that passes `predicateFn`.

```ts file=./samples/count.ts

```

### countBy {#count_by}

The `countBy` method counts the occurrences of values in the collection by `selectFn`.
By default the equality check occurs on the item.

```ts file=./samples/count-by.ts

```

### crossJoin {#cross_join}

The `crossJoin` method cross joins the collection's values among `iterables`, returning a Cartesian product with all possible permutations.

```ts file=./samples/cross-join.ts

```

### entries

The `entries` returns an ListCollection of key, value pairs for every entry in the collection.

```ts file=./samples/entries.ts

```

### every

The `every` method determines whether all items in the collection matches `predicateFn`.

```ts file=./samples/every.ts

```

### filter

The `filter` method filters the collection using `predicateFn`, keeping only those items that pass `predicateFn`.

```ts file=./samples/filter.ts

```

### validate

The `validate` method filters all items that matches the `schema` and transforms them afterwards.
The `schema` can be any [standard schema](https://standardschema.dev/).

```ts file=./samples/validate.ts

```

### first

The `first` method returns the first item in the collection that passes `predicateFn`.
By default it will get the first item. If the collection is empty or no items passes `predicateFn` than null i returned.

```ts file=./samples/first.ts

```

### firstOr {#first_or}

The `firstOr` method returns the first item in the collection that passes `predicateFn`
By default it will get the first item. If the collection is empty or no items passes `predicateFn` than `defaultValue`.

```ts file=./samples/first-or.ts

```

### firstOrFail {#first_or_fail}

The `firstOrFail` method returns the first item in the collection that passes `predicateFn`.
By default it will get the first item. If the collection is empty or no items passes `predicateFn` than error is thrown.

```ts file=./samples/first-or-fail.ts

```

### flatMap {#flat_map}

The `flatMap` method returns a new array formed by applying `mapFn` to each item of the array, and then collapses the result by one level.
It is identical to a `map` method followed by a `collapse` method.

```ts file=./samples/flat-map.ts

```

### forEach {#for_each}

The `forEach` method iterates through all items in the collection.

```ts file=./samples/for-each.ts

```

### get

The `get` method returns the item by index. If the item is not found null will be returned.

```ts file=./samples/get.ts

```

### getOr {#get_or}

The `getOr` method returns the item by index. If the item is not found, a default value will be returned.

```ts file=./samples/get-or.ts

```

### getOrFail {#get_or_fail}

The `getOrFail` method returns the item by index. If the item is not found an error will be thrown.

```ts file=./samples/get-or-fail.ts

```

### groupBy {#group_by}

The `groupBy` method groups the collection's items by `selectFn`.
By default the equality check occurs on the item.

```ts file=./samples/group-by.ts

```

### insertAfter {#insert_after}

The `insertAfter` method adds `Iterable` after the first item that matches `predicateFn`.

```ts file=./samples/insert-after.ts

```

### insertBefore {#insert_before}

The `insertBefore` method adds `Iterable` before the first item that matches `predicateFn`.

```ts file=./samples/insert-before.ts

```

### isEmpty {#is_empty}

The `isEmpty` returns true if the collection is empty.

```ts file=./samples/is-empty.ts

```

### isNotEmpty {#is_not_empty}

The `isEmpty` returns true if the collection is empty.

```ts file=./samples/is-not-empty.ts

```

### join

The `join` method joins the collection's items with `separator`. An error will be thrown when if a non-string item is encountered.

```ts file=./samples/join.ts

```

```ts file=./samples/join-with-separator.ts

```

### keys

The `keys` method returns an ListCollection of keys in the collection.

### last

The `last` method returns the last item in the collection that passes `predicateFn`.
By default it will get the last item. If the collection is empty or no items passes `predicateFn` than null i returned.

```ts file=./samples/last.ts

```

### lastOr {#last_or}

The `lastOr` method returns the last item in the collection that passes `predicateFn`.
By default it will get the last item. If the collection is empty or no items passes `predicateFn` than `defaultValue`.

```ts file=./samples/last-or.ts

```

### lastOrFail {#last_or_fail}

The `lastOrFail` method returns the last item in the collection that passes `predicateFn`.
By default it will get the last item. If the collection is empty or no items passes `predicateFn` than error is thrown.

```ts file=./samples/last-or-fail.ts

```

### map

The `map` method iterates through the collection and passes each item to `mapFn`.
The `mapFn` is free to modify the item and return it, thus forming a new collection of modified items.

```ts file=./samples/map.ts

```

### max

The `max` method returns the max of all items in the collection. If the collection includes other than number items an error will be thrown.
If the collection is empty an error will also be thrown.

```ts file=./samples/max.ts

```

### median

The `median` method returns the median of all items in the collection. If the collection includes other than number items an error will be thrown.
If the collection is empty an error will also be thrown.

```ts file=./samples/median.ts

```

### min

The `min` method returns the min of all items in the collection. If the collection includes other than number items an error will be thrown.
If the collection is empty an error will also be thrown.

```ts file=./samples/min.ts

```

### nth

The `nth` method creates a new collection consisting of every n-th item.

```ts file=./samples/nth.ts

```

### padEnd {#pad_end}

The `padEnd` method pads this collection with `fillItems` until the resulting collection size reaches `maxLength`.
The padding is applied from the end of this collection.

```ts file=./samples/pad-end.ts

```

### padStart {#pad_start}

The `padStart` method pads this collection with `fillItems` until the resulting collection size reaches `maxLength`.
The padding is applied from the start of this collection.

```ts file=./samples/pad-start.ts

```

### page

The `page` method returns a new collection containing the items that would be present on `page` with custom `pageSize`.

```ts file=./samples/page.ts

```

### partition

The `partition` method is used to separate items that pass `predicateFn` from those that do not.

```ts file=./samples/partition.ts

```

### percentage

The `percentage` method may be used to quickly determine the percentage of items in the collection that pass `predicateFn`.
If the collection is empty an error will also be thrown.

```ts file=./samples/percentage.ts

```

### pipe

The `pipe` method passes the orignal collection to `callback` and returns the result from `callback`.

```ts file=./samples/pipe.ts

```

### prepend

The `prepend` method adds `Iterable` to the beginning of the collection.

```ts file=./samples/prepend.ts

```

### reduce

The `reduce` method executes `reduceFn` function on each item of the array, passing in the return value from the calculation on the preceding item.
The final result of running the reducer across all items of the array is a single value.

```ts file=./samples/reduce.ts

```

### reject

The `reject` method filters the collection using `predicateFn`, keeping only those items that not pass `predicateFn`.

```ts file=./samples/reject.ts

```

### repeat

The `repeat` method will repeat the original collection `amount` times.

```ts file=./samples/repeat.ts

```

### reverse

The `reverse` method will reverse the order of the collection.
The reversing of the collection will be applied in chunks that are the size of `chunkSize`.

```ts file=./samples/reverse.ts

```

### searchFirst {#search_first}

The `searchFirst` return the index of the first item that matches `predicateFn`.

```ts file=./samples/search-first.ts

```

### searchLast {#search_last}

The `searchLast` return the index of the last item that matches `predicateFn`.

```ts file=./samples/search-last.ts

```

### set

The `set` method updates the specified index with new value.

```ts file=./samples/set.ts

```

### shuffle

The `shuffle` method randomly shuffles the items in the collection. You can provide a custom Math.random function by passing in `mathRandom`.

```ts file=./samples/shuffle.ts

```

### size

The `size` returns the size of the collection.

```ts file=./samples/size.ts

```

### skip

The `skip` method skips the first `offset` items.

```ts file=./samples/skip.ts

```

### skipUntil {#skip_until}

The `skipUntil` method skips items until `predicateFn` returns true.

```ts file=./samples/skip-until.ts

```

### skipWhile {#skip_while}

The `skipWhile` method skips items until `predicateFn` returns false.

```ts file=./samples/skip-while.ts

```

### slice

The `slice` method creates porition of the original collection selected from `start` and `end`
where `start` and `end` (end not included) represent the index of items in the collection.

```ts file=./samples/slice.ts

```

### sliding

The `sliding` method returns a new collection of chunks representing a "sliding window" view of the items in the collection.

```ts file=./samples/sliding.ts

```

### sole

The `sole` method returns the first item in the collection that passes `predicateFn`, but only if `predicateFn` matches exactly one item.
If no items matches or multiple items are found an error will be thrown.

```ts file=./samples/sole.ts

```

### some

The `some` method determines whether at least one item in the collection matches `predicateFn`.

```ts file=./samples/some.ts

```

### sort

The `sort` method sorts the collection. You can provide a `comparator` function.

```ts file=./samples/sort.ts

```

### split

The `split` method breaks a collection evenly into `chunkAmount` of chunks.

```ts file=./samples/split.ts

```

### sum

The `sum` method returns the sum of all items in the collection. If the collection includes other than number items an error will be thrown.
If the collection is empty an error will also be thrown.

```ts file=./samples/sum.ts

```

### take

The `take` method takes the first `limit` items.

```ts file=./samples/take.ts

```

```ts file=./samples/take-negative.ts

```

### takeUntil {#take_until}

The `takeUntil` method takes items until `predicateFn` returns true.

```ts file=./samples/take-until.ts

```

### takeWhile {#take_while}

The `takeWhile` method takes items until `predicateFn` returns false.

```ts file=./samples/take-while.ts

```

### tap

The `tap` method passes a copy of the original collection to `callback`, allowing you to do something with the items while not affecting the original collection.

```ts file=./samples/tap.ts

```

### toArray {#to_array}

The `toArray` method converts the collection to a new `Array`.

```ts file=./samples/to-array.ts

```

### toIterator {#to_iterator}

The `toIterator` method converts the collection to a `Iterator`.

```ts file=./samples/to-iterator.ts

```

### toMap {#to_map}

The `toMap` method converts the collection to a new `Map`.
An error will be thrown if item is not a tuple of size 2.

```ts file=./samples/to-map.ts

```

### toRecord {#to_record}

The `toRecord` method converts the collection to a new `Record`.
An error will be thrown if item is not a tuple of size 2 where the first element is a string or a number.

```ts file=./samples/to-record.ts

```

### unique

The `unique` method removes all duplicate values from the collection by `selectFn`.
By default the equality check occurs on the item.

```ts file=./samples/unique.ts

```

Equality check on a field in the item.

```ts file=./samples/unique-by-field.ts

```

### copy

The `copy` method returns a copy of the collection.

```ts file=./samples/copy.ts

```

### when

The `when` method will execute `callback` when `condition` evaluates to true.

```ts file=./samples/when.ts

```

### whenEmpty {#when_empty}

The `whenEmpty` method will execute `callback` when the collection is empty.

```ts file=./samples/when-empty.ts

```

```ts file=./samples/when-empty-skip.ts

```

### whenNot {#when_not}

The `whenNot` method will execute `callback` when `condition` evaluates to false.

```ts file=./samples/when-not.ts

```

### whenNotEmpty {#when_not_empty}

The `whenNotEmpty` method will execute `callback` when the collection is not empty.

```ts file=./samples/when-not-empty-skip.ts

```

```ts file=./samples/when-not-empty.ts

```

## Static methods

### concat

The `concat` method concatenates multiple `Iterable`'s and returns a new collection.

```ts file=./samples/concat.ts

```

### difference

The `difference` method will return the values in the original collection that are not present in `Iterable`.
By default the equality check occurs on the item.

```ts file=./samples/difference.ts

```

Equality check on a field in the item.

```ts file=./samples/difference-by-field.ts

```

The `difference` method is also available as a static method.

```ts file=./samples/difference-static.ts

```

### zip

The `zip` method merges together the values of `Iterable` with the values of the collection at their corresponding index.
The returned collection has size of the shortest collection. The `zip` method is also available as a static method.

```ts file=./samples/zip.ts

```

## Further information

For further information refer to [`eridu-tech/collection`](https://eridu-tech.github.io/eridu-tech-core/modules/Collection.html) API docs.
