import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RechercheByIDComponent } from './recherche-by-id.component';

describe('RechercheByIDComponent', () => {
  let component: RechercheByIDComponent;
  let fixture: ComponentFixture<RechercheByIDComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RechercheByIDComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(RechercheByIDComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
