import {
  validateRegistrationData,
  UserRegistrationError
} from "../../src/services/app-user.service";

describe("app-user.service - validacao do registo", () => {
  const validData = {
    name: "Utilizador Teste",
    email: "teste@exemplo.invalid",
    password: "PalavraPasseSegura123!"
  };

  it("aceita dados validos", () => {
    expect(
      validateRegistrationData(validData)
    ).toEqual(validData);
  });

  it("normaliza nome e email", () => {
    const result = validateRegistrationData({
      name: " Utilizador Teste ",
      email: " TESTE@EXEMPLO.INVALID ",
      password: validData.password
    });

    expect(result.name).toBe("Utilizador Teste");
    expect(result.email).toBe("teste@exemplo.invalid");
  });

  it("rejeita nomes demasiado curtos", () => {
    expect(() =>
      validateRegistrationData({
        ...validData,
        name: "A"
      })
    ).toThrow(UserRegistrationError);
  });

  it("rejeita nomes demasiado compridos", () => {
    expect(() =>
      validateRegistrationData({
        ...validData,
        name: "A".repeat(181)
      })
    ).toThrow(UserRegistrationError);
  });

  it("rejeita emails invalidos", () => {
    expect(() =>
      validateRegistrationData({
        ...validData,
        email: "email-invalido"
      })
    ).toThrow(UserRegistrationError);
  });

  it("rejeita palavras-passe curtas", () => {
    expect(() =>
      validateRegistrationData({
        ...validData,
        password: "123456"
      })
    ).toThrow(UserRegistrationError);
  });

  it("rejeita palavras-passe demasiado compridas", () => {
    expect(() =>
      validateRegistrationData({
        ...validData,
        password: "A".repeat(201)
      })
    ).toThrow(UserRegistrationError);
  });
});