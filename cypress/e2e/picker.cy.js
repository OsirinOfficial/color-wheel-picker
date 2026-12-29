const shadow = (selector) => cy.get('color-wheel-picker').shadow().find(selector);

describe('Color Wheel Picker – demo', () => {
  beforeEach(() => {
    cy.visit('/');
  });

  it('pokazuje domyślny kolor z atrybutu value', () => {
    shadow('.output').should('have.value', '#3B82F6');
  });

  it('przełącza format na RGB i HSL', () => {
    shadow('.format').select('rgb');
    shadow('.output')
      .should('have.value', 'rgb(59, 130, 246)')
      .and('have.attr', 'readonly');

    shadow('.format').select('hsl');
    shadow('.output')
      .invoke('val')
      .should('match', /^hsl\(\d+, \d+%, \d+%\)$/);
  });

  it('suwak jasności przyciemnia kolor do czerni', () => {
    shadow('.brightness').invoke('val', 0).trigger('input');
    shadow('.output').should('have.value', '#000000');
  });

  it('wpisanie kodu HEX zmienia kolor i wysyła zdarzenie change', () => {
    shadow('.output').clear().type('#ff0000');
    cy.get('#log').should('contain', 'change → #ff0000');
  });

  it('błędny kod HEX oznacza pole jako niepoprawne', () => {
    shadow('.output').clear().type('xyz');
    shadow('.output').should('have.class', 'invalid');
  });

  it('klawiatura zmienia kolor', () => {
    shadow('.output')
      .invoke('val')
      .then((before) => {
        shadow('canvas').focus().trigger('keydown', { key: 'ArrowRight' });
        shadow('.output').should('not.have.value', before);
      });
  });

  it('przycisk Kopiuj zapisuje wartość w schowku i pokazuje komunikat', () => {
    cy.window().then((win) => {
      cy.stub(win.navigator.clipboard, 'writeText').resolves().as('copy');
    });
    shadow('.copy').click();
    cy.get('@copy').should('have.been.calledWith', '#3B82F6');
    shadow('.status').should('contain', 'Skopiowano!');
  });

  it('generuje paletę harmonii i usuwa z niej kolor', () => {
    shadow('.gen').click();
    shadow('.sw').should('have.length', 3);

    shadow('.rm').first().click({ force: true });
    shadow('.sw').should('have.length', 2);

    shadow('.clear').click();
    shadow('.empty').should('be.visible');
  });

  it('dodaje bieżący kolor do palety i wysyła palettechange', () => {
    shadow('.add').click();
    shadow('.sw').should('have.length', 1);
    shadow('.caption').should('have.text', '#3b82f6');
    shadow('.add').should('be.disabled');
    cy.get('#log').should('contain', 'paleta: #3b82f6');
  });

  it('wartość trafia do formularza (FormData)', () => {
    cy.get('color-wheel-picker').then(($el) => {
      $el[0].value = '#00ff00';
    });
    cy.get('.submit').click();
    cy.get('#log').should('contain', 'kolor = #00ff00');
  });

  it('reset formularza przywraca wartość z atrybutu value', () => {
    cy.get('color-wheel-picker').then(($el) => {
      $el[0].value = '#00ff00';
    });
    cy.get('#form').then(($form) => {
      $form[0].reset();
    });
    shadow('.output').should('have.value', '#3B82F6');
  });
});