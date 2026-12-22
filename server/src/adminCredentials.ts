import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { normalizeLogin, validLogin } from "./password";

const minimumPasswordLength = 12;
const maximumPasswordLength = 1024;

function checkedLogin(value: string) {
  const login = normalizeLogin(value);
  if (!validLogin(login)) {
    throw new Error(
      "Логин должен содержать 3–80 символов. Используйте латинские буквы, цифры, точку, дефис или подчёркивание.",
    );
  }
  return login;
}

function checkedPassword(password: string) {
  if (
    password.length < minimumPasswordLength ||
    password.length > maximumPasswordLength ||
    !password.trim() ||
    /[\r\n\0]/.test(password)
  ) {
    throw new Error(
      "Введите пароль длиной от 12 до 1024 символов без переноса строки.",
    );
  }
  return password;
}

async function passwordFromStdin() {
  let value = "";
  process.stdin.setEncoding("utf8");
  for await (const chunk of process.stdin) {
    value += String(chunk);
    if (value.length > maximumPasswordLength + 2) {
      throw new Error("Пароль слишком длинный.");
    }
  }
  return checkedPassword(value.replace(/\r?\n$/, ""));
}

export async function readAdminCredentials(suppliedLogin?: string) {
  if (!process.stdin.isTTY) {
    if (!suppliedLogin) {
      throw new Error(
        "Запустите команду в терминале или передайте логин аргументом, а пароль через stdin.",
      );
    }
    return {
      login: checkedLogin(suppliedLogin),
      password: await passwordFromStdin(),
    };
  }

  if (!process.stderr.isTTY) {
    throw new Error("Для интерактивного ввода подключите терминал.");
  }

  const silentOutput = new Writable({
    write(_chunk, _encoding, done) {
      done();
    },
  });
  const reader = createInterface({
    input: process.stdin,
    output: silentOutput,
    terminal: true,
    historySize: 0,
  });
  const cancellation = new AbortController();
  const interrupt = () => cancellation.abort();
  reader.once("close", interrupt);
  reader.on("SIGINT", interrupt);
  process.once("SIGINT", interrupt);
  process.once("SIGTERM", interrupt);

  async function ask(label: string) {
    process.stderr.write(label);
    try {
      return await reader.question("", { signal: cancellation.signal });
    } finally {
      process.stderr.write("\n");
    }
  }

  try {
    const login = checkedLogin(
      suppliedLogin ?? (await ask("Логин администратора (скрытый ввод): ")),
    );
    const password = checkedPassword(await ask("Пароль (скрытый ввод): "));
    if (password !== (await ask("Повторите пароль (скрытый ввод): "))) {
      throw new Error("Пароли не совпадают.");
    }
    return { login, password };
  } catch (error) {
    if (cancellation.signal.aborted) {
      throw new Error("Создание учётной записи отменено.", { cause: error });
    }
    throw error;
  } finally {
    reader.close();
    process.off("SIGINT", interrupt);
    process.off("SIGTERM", interrupt);
  }
}
