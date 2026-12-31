-    1

    * foo

---

<!-- Parser splits the first indented line after a list into its own code node -->

1. 1
  100.    1

         ```
         * foo
         ```

---

<!-- Parser splits the first indented line after a list into its own code node -->

1. 1
  100.    1

         ~~~
         * foo
         ~~~

---

1. 1
  1000.    1

		 * foo

---

1. 1
  100.    1

  	* foo

---

>    100.    1
>
>       	* foo

---

> 1. 1
>   100.    1
>
>          * foo

---

- a
  1. 1
    100.    2

           * foo

---

<!-- Parser splits consecutive indented lines after a list into separate code nodes -->

1. 1
  1000.    1

         * foo
         * bar

---

1. 1
  1000.    1

         * foo

1. a
2. b

---

1. [ ] 1
  100.    [x] 2

         * foo
